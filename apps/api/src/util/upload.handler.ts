import { randomUUID } from "crypto";
import { containerClient } from "../configs/storage.config";


interface UploadFile {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
}

export const uploadFileToAzure = async (file: UploadFile) => {
  const extension = file.originalname.split(".").pop();

  const blobName = `${randomUUID()}.${extension}`;

  const blockBlobClient = containerClient.getBlockBlobClient(blobName);

  await blockBlobClient.uploadData(file.buffer, {
    blobHTTPHeaders: {
      blobContentType: file.mimetype,
    },
  });

  return {
    blobName,
    url: blockBlobClient.url,
  };
};