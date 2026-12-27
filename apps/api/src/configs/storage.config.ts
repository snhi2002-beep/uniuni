import { BlobServiceClient } from "@azure/storage-blob";
import { configs } from "./dotenv.config";


if(!configs.azure_conn_str || !configs.azure_cont_name){
    process.exit(1);
}

const blobServiceClient = BlobServiceClient.fromConnectionString(
  configs.azure_conn_str,
);

export const containerClient = blobServiceClient.getContainerClient(
  configs.azure_cont_name,
);

export const initializeAzureStorage = async () => {
  await containerClient.createIfNotExists();
};