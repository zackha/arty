export const useFileStorage = () => {
  const supabase = useSupabaseClient();
  const ticketAttachmentMaxSize = 1024 * 1024;
  const ext = (file: File) => file.name.split(".").pop()?.toLowerCase() || "png";

  const getPublicUrl = (bucket: StorageBucket, path?: string | null) => (path ? supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl : "");

  const removeFromBucket = async (bucket: StorageBucket, paths: Array<string | null | undefined>) => {
    const list = [...new Set(paths.filter((path): path is string => Boolean(path)))];
    if (!list.length) return;

    const { error } = await supabase.storage.from(bucket).remove(list);
    if (error) throw new Error(error.message);
  };

  const uploadUserAvatar = async (orgId: string, userId: string, file: File) => {
    const path = `${orgId}/${userId}/avatar-${Date.now()}.${ext(file)}`;
    const { error } = await supabase.storage.from("user-avatars").upload(path, file, { upsert: true, contentType: file.type || undefined });
    if (error) throw new Error(error.message);
    return path;
  };

  const uploadOrgLogo = async (orgId: string, file: File, versioned = true) => {
    const path = versioned ? `${orgId}/logo-${Date.now()}.${ext(file)}` : `${orgId}/logo.${ext(file)}`;
    const { error } = await supabase.storage.from("org-logos").upload(path, file, { upsert: true, contentType: file.type || undefined });
    if (error) throw new Error(error.message);
    return path;
  };

  const uploadChatThreadIcon = async (orgId: string, file: File, key: string = crypto.randomUUID()) => {
    const path = `${orgId}/${key}/icon-${Date.now()}.${ext(file)}`;
    const { error } = await supabase.storage.from("chat-thread-icons").upload(path, file, { upsert: true, contentType: file.type || undefined });
    if (error) throw new Error(error.message);
    return path;
  };

  const prepareTicketAttachmentUploads = (orgId: string, ticketId: string, files: File[]) =>
    files.map((file) => {
      if (file.size > ticketAttachmentMaxSize) throw new Error(`1MB üstü dosya: ${file.name}`);
      return {
        file,
        path: `${orgId}/${ticketId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.\-() ]+/g, "_")}`,
        name: file.name,
        size: file.size,
        mime: file.type || undefined,
      };
    });

  const prepareTicketCommentAttachmentUploads = (orgId: string, ticketId: string, commentId: string, files: File[]) =>
    files.map((file) => {
      if (file.size > ticketAttachmentMaxSize) throw new Error(`1MB üstü dosya: ${file.name}`);
      return {
        file,
        path: `${orgId}/${ticketId}/comments/${commentId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.\-() ]+/g, "_")}`,
        name: file.name,
        size: file.size,
        mime: file.type || undefined,
      };
    });

  const prepareChatAttachmentUploads = (orgId: string, threadId: string, messageId: string, files: File[]) =>
    files.map((file) => {
      if (file.size > ticketAttachmentMaxSize) throw new Error(`1MB üstü dosya: ${file.name}`);
      return {
        file,
        path: `${orgId}/${threadId}/${messageId}/${crypto.randomUUID()}-${file.name.replace(/[^\w.\-() ]+/g, "_")}`,
        name: file.name,
        size: file.size,
        mime: file.type || undefined,
      };
    });

  const uploadPreparedTicketAttachments = async (files: Array<AttachmentUpload & { file: File }>) => {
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

  const uploadPreparedChatAttachments = async (files: Array<AttachmentUpload & { file: File }>) => {
    await Promise.all(
      files.map(async (item) => {
        const { error } = await supabase.storage.from("chat-attachments").upload(item.path, item.file, {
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
    uploadChatThreadIcon,
    prepareTicketAttachmentUploads,
    prepareTicketCommentAttachmentUploads,
    prepareChatAttachmentUploads,
    uploadPreparedTicketAttachments,
    uploadPreparedChatAttachments,
  };
};
