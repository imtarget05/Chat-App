import { v2 as cloudinary } from "cloudinary";

import { getConfig } from "../config.js";

const config = getConfig();

cloudinary.config({
  cloud_name: config.cloudinaryCloudName,
  api_key: config.cloudinaryApiKey,
  api_secret: config.cloudinaryApiSecret,
});

export default cloudinary;
