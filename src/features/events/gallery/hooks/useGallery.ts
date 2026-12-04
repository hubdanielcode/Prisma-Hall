"use client";

import {
  createGalleryPicture as createGalleryPictureAction,
  deleteGalleryPicture as deleteGalleryPictureAction,
  editGalleryPicture as editGalleryPictureAction,
  getEventPictures,
  likeEventPicture as likeEventPictureAction,
} from "@/actions";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { GalleryPictureProps } from "../types/galleryPicture";

const useGallery = () => {
  const queryClient = useQueryClient();

  /* - Query de leitura - */

  const { data, isLoading, error } = useQuery({ queryKey: ["gallery"], queryFn: () => getEventPictures() });

  /* - Definições - */

  const pictures = data ?? [];

  /* - Mutations - */

  // 1. LikePictureMutation (com atualização otimista instantânea para não parecer travado durante o roundtrip na Vercel)

  const { mutateAsync: likePictureMutation, isPending: isLikingPicture } = useMutation({
    mutationFn: (pictureId: string) => likeEventPictureAction(pictureId),
    onMutate: async (pictureId: string) => {
      await queryClient.cancelQueries({ queryKey: ["gallery"] });
      const previousPictures = queryClient.getQueryData<GalleryPictureProps[]>(["gallery"]);

      queryClient.setQueryData<GalleryPictureProps[]>(["gallery"], (current) =>
        (current ?? []).map((picture) => {
          if (picture.id !== pictureId) {
            return picture;
          }

          const nextLiked = !picture.likedByMe;

          return {
            ...picture,
            likedByMe: nextLiked,
            likes: Math.max(0, picture.likes + (nextLiked ? 1 : -1)),
          };
        }),
      );

      return { previousPictures };
    },
    onError: (_error, _pictureId, context) => {
      if (context?.previousPictures) {
        queryClient.setQueryData(["gallery"], context.previousPictures);
      }
    },
    onSuccess: async (likePictureMutationResult, _pictureId, context) => {
      if (!likePictureMutationResult && context?.previousPictures) {
        queryClient.setQueryData(["gallery"], context.previousPictures);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["gallery"] });
    },
  });

  // 2. CreatePictureMutation

  const { mutateAsync: createPictureMutation } = useMutation({
    mutationFn: createGalleryPictureAction,
    onSuccess: async (createPictureMutationResult) => {
      if (createPictureMutationResult) {
        queryClient.invalidateQueries({ queryKey: ["gallery"] });
      }
    },
  });

  // 3. EditPictureMutation

  const { mutateAsync: editPictureMutation } = useMutation({
    mutationFn: editGalleryPictureAction,
    onSuccess: async (editPictureMutationResult) => {
      if (editPictureMutationResult) {
        queryClient.invalidateQueries({ queryKey: ["gallery"] });
      }
    },
  });

  // 4. DeletePictureMutation

  const { mutateAsync: deletePictureMutation } = useMutation({
    mutationFn: deleteGalleryPictureAction,
    onSuccess: async (deletePictureMutationResult) => {
      if (deletePictureMutationResult) {
        queryClient.invalidateQueries({ queryKey: ["gallery"] });
      }
    },
  });

  return {
    /* - Query de leitura - */

    pictures,
    isLoading,
    error,

    /* - Mutations - */

    likePictureMutation,
    isLikingPicture,
    createPictureMutation,
    editPictureMutation,
    deletePictureMutation,
  };
};

export { useGallery };
