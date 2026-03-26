export const useFileStorage = () => {
  const supabase = useSupabaseClient();
  const ticketAttachmentMaxSize = 1024 * 1024;

  const getPublicUrl = (bucket: "user-avatars" | "org-logos" | "ticket-attachments", path?: string | null) =>
    path ? supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl : "";

  const removeFromBucket = async (bucket: "user-avatars" | "org-logos" | "ticket-attachments", paths: Array<string | null | undefined>) => {
    const list = [...new Set(paths.filter((path): path is string => Boolean(path)))];
    if (!list.length) return;

    const { error } = await supabase.storage.from(bucket).remove(list);
    if (error) throw new Error(error.message);
  };

  const uploadUserAvatar = async (orgId: string, userId: string, file: File) => {
    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const path = `${orgId}/${userId}/avatar-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("user-avatars").upload(path, file, { upsert: true, contentType: file.type || undefined });
    if (error) throw new Error(error.message);
    return path;
  };

  const uploadOrgLogo = async (orgId: string, file: File, versioned = true) => {
    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const path = versioned ? `${orgId}/logo-${Date.now()}.${ext}` : `${orgId}/logo.${ext}`;
    const { error } = await supabase.storage.from("org-logos").upload(path, file, { upsert: true, contentType: file.type || undefined });
    if (error) throw new Error(error.message);
    return path;
  };

  const prepareTicketAttachmentUploads = (ticketId: string, files: File[]) => {
    const list: Array<TicketAttachmentUpload & { file: File }> = [];
    for (const file of files) {
      if (file.size > ticketAttachmentMaxSize) throw new Error(`1MB üstü dosya: ${file.name}`);
      list.push({
        file,
        path: `tickets/${ticketId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.\-() ]+/g, "_")}`,
        name: file.name,
        size: file.size,
        mime: file.type || undefined,
      });
    }
    return list;
  };

  const prepareTicketCommentAttachmentUploads = (ticketId: string, commentId: string, files: File[]) => {
    const list: Array<TicketAttachmentUpload & { file: File }> = [];
    for (const file of files) {
      if (file.size > ticketAttachmentMaxSize) throw new Error(`1MB üstü dosya: ${file.name}`);
      list.push({
        file,
        path: `tickets/${ticketId}/comments/${commentId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.\-() ]+/g, "_")}`,
        name: file.name,
        size: file.size,
        mime: file.type || undefined,
      });
    }
    return list;
  };

  const uploadPreparedTicketAttachments = async (files: Array<TicketAttachmentUpload & { file: File }>) => {
    await Promise.all(
      files.map(async (item) => {
        const { error } = await supabase.storage.from("ticket-attachments").upload(item.path, item.file, {
          upsert: false,
          contentType: item.file.type || undefined,
        });
        if (error) throw new Error(error.message);
      }),
    );

    return files.map(({ file, ...item }) => item);
  };

  return {
    ticketAttachmentMaxSize,
    getPublicUrl,
    removeFromBucket,
    uploadUserAvatar,
    uploadOrgLogo,
    prepareTicketAttachmentUploads,
    prepareTicketCommentAttachmentUploads,
    uploadPreparedTicketAttachments,
  };
};
