"use server";

import { prisma } from "@/lib/server/services/prisma";
import { validateSession } from "../../authentication/validateSession";
import type { ProfileProps } from "@/features/authentication/types/profile";

const getProfile = async (): Promise<ProfileProps | false> => {
  const validSession = await validateSession();

  if (!validSession) {
    return false;
  }

  try {
    const userData = await prisma.user.findUnique({
      where: { id: validSession.user.id },
      select: {
        id: true,
        name: true,
        profilePicture: true,
        role: true,
        verifiedUserBadge: true,
        oldUserBadge: true,
        frequentUserBadge: true,
        createdAt: true,
        validatedAt: true,
        updatedAt: true,
      },
    });

    if (!userData) {
      return false;
    }

    const profileData = await prisma.profile.findUnique({
      where: { userId: validSession.user.id },
      select: {
        phoneNumber: true,
        socialSecurityNumber: true,
        birthDate: true,
        zipCode: true,
        city: true,
        state: true,
        neighborhood: true,
        street: true,
        number: true,
        complement: true,
      },
    });

    return {
      id: userData.id,
      name: userData.name,
      profilePicture: userData.profilePicture,
      role: userData.role,
      verifiedBadge: userData.verifiedUserBadge,
      oldUser: userData.oldUserBadge,
      frequentUser: userData.frequentUserBadge,
      createdAt: userData.createdAt,
      validatedAt: userData.validatedAt,
      updatedAt: userData.updatedAt,
      ...profileData,
    };
  } catch {
    return false;
  }
};

export { getProfile };
