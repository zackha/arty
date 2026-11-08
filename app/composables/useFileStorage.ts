const FILENAME_SAFE_REGEX = /[^\w.\-() ]+/g;
const buildAttachmentEntry = (pathPrefix: string, file: File) => {
  if (file.size > MAX_ATTACHMENT_SIZE) throw new Error(`1MB üstü dosya: ${file.name}`);
  return {
    file,
    path: `${pathPrefix}/${crypto.randomUUID()}-${file.name.replace(FILENAME_SAFE_REGEX, "_")}`,
    name: file.name,
    size: file.size,
    mime: file.type || undefined,
  };
};

export const useFileStorage = () => {
  const supabase = useSupabaseClient();
  const ext = (file: File) => file.name.split(".").pop()?.toLowerCase() || "png";
  const fileKey = (file: File) => `${file.name}-${file.size}-${file.lastModified}`;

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

  // Saves a just-uploaded file's path; if saving fails the file is removed again, so no upload is left without the
  // row that points at it. Returns the path.
  const uploadAndSave = async (bucket: StorageBucket, upload: Promise<string>, save: (path: string) => Promise<unknown>) => {
    const path = await upload;
    try {
      await save(path);
    } catch (error) {
      await removeFromBucket(bucket, [path]).catch(() => {});
      throw error;
    }
    return path;
  };

  const useAttachmentDropzone = (files: { value: File[] }, maxSize = MAX_ATTACHMENT_SIZE) => {
    const dragCounter = ref(0);

    const maxFiles = 10;

    const addFiles = (incoming: Iterable<File>) => {
      const next = [...files.value];
      const seen = new Set(next.map(fileKey));
      const oversized: string[] = [];

      for (const file of incoming) {
        if (next.length >= maxFiles) {
          push.error(`En fazla ${maxFiles} dosya eklenebilir`);
          break;
        }

        if (file.size > maxSize) {
          oversized.push(file.name);
          continue;
        }

        const key = fileKey(file);
        if (seen.has(key)) continue;
        seen.add(key);
        next.push(file);
      }

      if (oversized.length) push.error(`Dosya boyutu 1MB'ı geçemez: ${oversized.join(", ")}`);
      files.value = next;
    };

    const onFiles = (event: Event) => {
      const input = event.target as HTMLInputElement;
      addFiles(input.files ?? []);
      input.value = "";
    };

    const onDragEnter = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes("Files")) return;
      dragCounter.value++;
    };

    const onDragLeave = () => {
      dragCounter.value = Math.max(0, dragCounter.value - 1);
    };

    const onDragOver = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
    };

    const onDrop = (event: DragEvent) => {
      event.preventDefault();
      dragCounter.value = 0;
      addFiles(event.dataTransfer?.files ?? []);
    };

    // Pasted files, such as a screenshot, are attached instead of reaching the text (the editor leaves a prevented paste
    // alone). Not when the clipboard also holds text: Excel and Word put a picture of what was copied beside it.
    const onPaste = (event: ClipboardEvent) => {
      const data = event.clipboardData;
      if (!data?.files.length || data.types.includes("text/plain")) return;
      event.preventDefault();
      const time = new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }).replace(":", ".");
      // A screenshot comes as "image.png" from every app.
      addFiles([...data.files].map((file) => (file.name === "image.png" ? new File([file], `Ekran görüntüsü ${time}.png`, { type: file.type }) : file)));
    };

    return { dragCounter, onFiles, onDragEnter, onDragLeave, onDragOver, onDrop, onPaste };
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

  const uploadChatThreadIcon = async (orgId: string, file: File, threadId: string) => {
    const path = `${orgId}/${threadId}/icon-${Date.now()}.${ext(file)}`;
    await uploadFiles("chat-thread-icons", { path }, [file]);
    return path;
  };

  const prepareTicketAttachmentUploads = (orgId: string, ticketId: string, files: File[]) => files.map((f) => buildAttachmentEntry(`${orgId}/${ticketId}`, f));

  const prepareTicketCommentAttachmentUploads = (orgId: string, ticketId: string, commentId: string, files: File[]) =>
    files.map((f) => buildAttachmentEntry(`${orgId}/${ticketId}/comments/${commentId}`, f));

  const prepareChatAttachmentUploads = (orgId: string, threadId: string, messageId: string, files: File[]) =>
    files.map((f) => buildAttachmentEntry(`${orgId}/${threadId}/${messageId}`, f));

  const uploadPrepared = async (bucket: StorageBucket, files: Array<AttachmentUpload & { file: File }>) => {
    const attachments = files.map(({ file, ...item }) => item);
    await uploadFiles(
      bucket,
      { attachments: JSON.stringify(attachments) },
      files.map((item) => item.file),
    );
    return attachments;
  };

  const uploadPreparedTicketAttachments = (files: Array<AttachmentUpload & { file: File }>) => uploadPrepared("ticket-attachments", files);
  const uploadPreparedChatAttachments = (files: Array<AttachmentUpload & { file: File }>) => uploadPrepared("chat-attachments", files);

  return {
    useAttachmentDropzone,
    getPublicUrl,
    removeFromBucket,
    uploadAndSave,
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
