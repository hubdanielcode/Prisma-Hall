import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { hash, prisma, recalculateEventRating } from "@/lib/server";
import { z } from "zod";

/* - Endpoint controlado exclusivo para usuários de teste do GeneraThor (regras de usuários reais permanecem 100% intactas) - */

const badgeLevelSchema = z.enum(["none", "bronze", "silver", "gold"]);

const simulationPayloadSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("upsert_test_user"),
    name: z.string().trim().min(2).max(50),
    email: z.email().max(50),
    password: z.string().min(6).max(30),
    validated: z.boolean().default(true),
    verifiedUserBadge: z.boolean().default(false),
    frequentUserBadge: badgeLevelSchema.default("none"),
    oldUserBadge: badgeLevelSchema.default("none"),
  }),
  z.object({
    action: z.literal("post_test_review"),
    email: z.email().max(50),
    eventId: z.string().uuid().optional(),
    rating: z.number().min(3.5).max(5),
    comment: z.string().trim().min(5).max(150),
  }),
  z.object({
    action: z.literal("like_gallery_photo"),
    email: z.email().max(50),
    imageId: z.string().uuid().optional(),
  }),
  z.object({
    action: z.literal("favorite_event"),
    email: z.email().max(50),
    eventId: z.string().uuid().optional(),
  }),
  z.object({
    action: z.literal("subscribe_newsletter"),
    email: z.email().max(50),
  }),
]);

// Valida o header Authorization: Bearer <segredo> em tempo constante para impedir acesso por usuários comuns.

const isValidSimulationRequest = (authorizationHeader: string | null) => {
  const configuredSecret = process.env.GENERATHOR_SIMULATION_SECRET?.trim() ?? "";

  if (configuredSecret.length < 32 || !authorizationHeader) {
    return false;
  }

  const bearerMatch = authorizationHeader.match(/^Bearer\s+(.+)$/i);

  if (!bearerMatch?.[1]) {
    return false;
  }

  const expectedBuffer = Buffer.from(configuredSecret);
  const receivedBuffer = Buffer.from(bearerMatch[1].trim());

  if (expectedBuffer.length !== receivedBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, receivedBuffer);
};

// Ajusta a data de criação apenas para contas de teste que possuem selo de antiguidade (mantendo coerência visual).

const buildCreatedAtForOldBadge = (oldUserBadge: "none" | "bronze" | "silver" | "gold") => {
  const yearsByBadge = { none: 0, bronze: 1, silver: 2, gold: 3 } as const;
  const yearsAgo = yearsByBadge[oldUserBadge];

  if (yearsAgo === 0) {
    return new Date();
  }

  const targetDate = new Date();
  targetDate.setFullYear(targetDate.getFullYear() - yearsAgo);
  targetDate.setMonth(targetDate.getMonth() - 2);

  return targetDate;
};

const POST = async (request: NextRequest) => {
  const configuredSecret = process.env.GENERATHOR_SIMULATION_SECRET?.trim() ?? "";

  if (configuredSecret.length < 32) {
    return NextResponse.json({ ok: false, error: "simulation_not_configured" }, { status: 503 });
  }

  if (!isValidSimulationRequest(request.headers.get("authorization"))) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const rawBody = await request.json().catch(() => null);
  const parsedBody = simulationPayloadSchema.safeParse(rawBody);

  if (!parsedBody.success) {
    return NextResponse.json({ ok: false, error: "invalid_payload" }, { status: 400 });
  }

  const payload = parsedBody.data;

  try {
    // 1. Provisionamento de usuário de teste (sempre role "user", nunca "admin", com variedade de 0 a 3 selos).

    if (payload.action === "upsert_test_user") {
      const existingUser = await prisma.user.findUnique({
        where: { email: payload.email },
        select: { id: true, role: true },
      });

      // Nunca altera contas administrativas existentes por segurança.

      if (existingUser?.role === "admin") {
        return NextResponse.json({ ok: false, error: "admin_protected" }, { status: 403 });
      }

      if (existingUser) {
        const updatedUser = await prisma.user.update({
          where: { id: existingUser.id },
          data: {
            name: payload.name,
            verifiedUserBadge: payload.verifiedUserBadge,
            frequentUserBadge: payload.frequentUserBadge,
            oldUserBadge: payload.oldUserBadge,
            validatedAt: payload.validated ? new Date() : null,
            needsRevalidation: false,
          },
          select: { id: true, email: true },
        });

        return NextResponse.json({ ok: true, userId: updatedUser.id, created: false }, { status: 200 });
      }

      const hashedPassword = await hash(payload.password, 10);
      const createdAt = buildCreatedAtForOldBadge(payload.oldUserBadge);

      const createdUser = await prisma.user.create({
        data: {
          name: payload.name,
          email: payload.email,
          password: hashedPassword,
          role: "user",
          verifiedUserBadge: payload.verifiedUserBadge,
          frequentUserBadge: payload.frequentUserBadge,
          oldUserBadge: payload.oldUserBadge,
          validatedAt: payload.validated ? new Date() : null,
          needsRevalidation: false,
          createdAt,
        },
        select: { id: true, email: true },
      });

      return NextResponse.json({ ok: true, userId: createdUser.id, created: true }, { status: 201 });
    }

    const simulatedUser = await prisma.user.findUnique({
      where: { email: payload.email },
      select: { id: true, email: true, role: true },
    });

    if (!simulatedUser || simulatedUser.role === "admin") {
      return NextResponse.json({ ok: false, error: "test_user_not_found" }, { status: 404 });
    }

    // 2. Publicação de avaliação realista em evento passado para usuários de teste (sem alterar postReview de usuários reais).

    if (payload.action === "post_test_review") {
      const targetEvent = payload.eventId
        ? await prisma.event.findFirst({
            where: { id: payload.eventId, isCancelled: false, startsAt: { lt: new Date() } },
            select: { id: true },
          })
        : await prisma.event.findFirst({
            where: {
              isCancelled: false,
              startsAt: { lt: new Date() },
              reviews: { none: { userId: simulatedUser.id } },
            },
            orderBy: { startsAt: "desc" },
            select: { id: true },
          });

      if (!targetEvent) {
        return NextResponse.json({ ok: true, skipped: "no_unreviewed_past_event" }, { status: 200 });
      }

      await prisma.review.upsert({
        where: { userId_eventId: { userId: simulatedUser.id, eventId: targetEvent.id } },
        update: { rating: payload.rating, comment: payload.comment },
        create: {
          userId: simulatedUser.id,
          eventId: targetEvent.id,
          rating: payload.rating,
          comment: payload.comment,
        },
      });

      await recalculateEventRating(targetEvent.id);

      return NextResponse.json({ ok: true, eventId: targetEvent.id }, { status: 201 });
    }

    // 3. Curtida em foto da galeria.

    if (payload.action === "like_gallery_photo") {
      const targetPicture = payload.imageId
        ? await prisma.gallery.findUnique({ where: { id: payload.imageId }, select: { id: true } })
        : await prisma.gallery.findFirst({
            where: { galleryLikes: { none: { userId: simulatedUser.id } } },
            orderBy: { happenedAt: "desc" },
            select: { id: true },
          });

      if (!targetPicture) {
        return NextResponse.json({ ok: true, skipped: "no_unliked_photo" }, { status: 200 });
      }

      await prisma.galleryLikes.upsert({
        where: { userId_imageId: { userId: simulatedUser.id, imageId: targetPicture.id } },
        update: {},
        create: { userId: simulatedUser.id, imageId: targetPicture.id },
      });

      return NextResponse.json({ ok: true, imageId: targetPicture.id }, { status: 201 });
    }

    // 4. Favoritar evento futuro.

    if (payload.action === "favorite_event") {
      const targetEvent = payload.eventId
        ? await prisma.event.findFirst({
            where: { id: payload.eventId, isCancelled: false, startsAt: { gt: new Date() } },
            select: { id: true },
          })
        : await prisma.event.findFirst({
            where: {
              isCancelled: false,
              startsAt: { gt: new Date() },
              favorites: { none: { userId: simulatedUser.id } },
            },
            orderBy: { startsAt: "asc" },
            select: { id: true },
          });

      if (!targetEvent) {
        return NextResponse.json({ ok: true, skipped: "no_upcoming_event" }, { status: 200 });
      }

      await prisma.favoriteEvent.upsert({
        where: { userId_eventId: { userId: simulatedUser.id, eventId: targetEvent.id } },
        update: {},
        create: { userId: simulatedUser.id, eventId: targetEvent.id },
      });

      return NextResponse.json({ ok: true, eventId: targetEvent.id }, { status: 201 });
    }

    // 5. Inscrição na newsletter.

    await prisma.newsletter.upsert({
      where: { userId_email: { userId: simulatedUser.id, email: simulatedUser.email } },
      update: { isSubscribed: true },
      create: { userId: simulatedUser.id, email: simulatedUser.email, isSubscribed: true },
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: false, error: "simulation_failed" }, { status: 500 });
  }
};

export { POST };
