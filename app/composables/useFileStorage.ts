export const useFileStorage = () => {
  const supabase = useSupabaseClient();
  const ticketAttachmentMaxSize = 1024 * 1024;
  const ext = (file: File) => file.name.split(".").pop()?.toLowerCase() || "png";

  const getPublicUrl = (bucket: StorageBucket, path?: string | null) => (path ? supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl : "");

  const uploadFiles = async <T>(bucket: StorageBucket, fields: Record<string, string | undefined>, files: File[]) => {
    const form = new FormData();
    form.append("bucket", bucket);
    for (const [key, value] of Object.entries(fields)) {
      if (value === undefined) continue;
      form.append(key, value);
    }
    for (const file of files) form.append("files", file, file.name);
    return await $fetch<T>("/api/storage/upload", { method: "POST", body: form });
  };

  const removeFromBucket = async (bucket: StorageBucket, paths: Array<string | null | undefined>) => {
    const list = [...new Set(paths.filter((path): path is string => Boolean(path)))];
    if (!list.length) return;

    await $fetch("/api/storage/delete", { method: "POST", body: { bucket, paths: list } });
  };

  const uploadUserAvatar = async (orgId: string, userId: string, file: File) => {
    const path = `${orgId}/${userId}/avatar-${Date.now()}.${ext(file)}`;
    await uploadFiles("user-avatars", { path }, [file]);
    return path;
  };

  const uploadOrgLogo = async (orgId: string, file: File, versioned = true) => {
    const path = versioned ? `${orgId}/logo-${Date.now()}.${ext(file)}` : `${orgId}/logo.${ext(file)}`;
    await uploadFiles("org-logos", { path }, [file]);
    return path;
  };

  const uploadChatThreadIcon = async (orgId: string, file: File, key: string = crypto.randomUUID()) => {
    const path = `${orgId}/${key}/icon-${Date.now()}.${ext(file)}`;
    await uploadFiles("chat-thread-icons", { path }, [file]);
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
    const attachments = files.map(({ file, ...item }) => item);
    await uploadFiles(
      "ticket-attachments",
      { attachments: JSON.stringify(attachments) },
      files.map((item) => item.file),
    );
    return attachments;
  };

  const uploadPreparedChatAttachments = async (files: Array<AttachmentUpload & { file: File }>) => {
    const attachments = files.map(({ file, ...item }) => item);
    await uploadFiles(
      "chat-attachments",
      { attachments: JSON.stringify(attachments) },
      files.map((item) => item.file),
    );
    return attachments;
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
