import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export interface UploadResult {
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
}

export async function uploadImage(
  fileBuffer: Buffer,
  folder: string = "kinta/products"
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder,
          resource_type: "image",
          transformation: [{ quality: "auto", fetch_format: "auto" }],
          allowed_formats: ["jpg", "jpeg", "png", "webp", "gif"],
          max_bytes: 10 * 1024 * 1024,
        },
        (error, result) => {
          if (error) reject(error);
          else
            resolve({
              url: result!.secure_url,
              publicId: result!.public_id,
              width: result!.width,
              height: result!.height,
              format: result!.format,
            });
        }
      )
      .end(fileBuffer);
  });
}

export async function uploadImageFromBase64(
  base64: string,
  folder: string = "kinta/products"
): Promise<UploadResult> {
  const result = await cloudinary.uploader.upload(base64, {
    folder,
    resource_type: "image",
    transformation: [{ quality: "auto", fetch_format: "auto" }],
  });
  return {
    url: result.secure_url,
    publicId: result.public_id,
    width: result.width,
    height: result.height,
    format: result.format,
  };
}

export async function deleteImage(publicId: string): Promise<void> {
  await cloudinary.uploader.destroy(publicId);
}

export async function analyzeImage(imageUrl: string) {
  const result = await cloudinary.api.resource(imageUrl, {
    image_metadata: true,
    colors: true,
    phash: true,
  });
  return result;
}

export default cloudinary;
