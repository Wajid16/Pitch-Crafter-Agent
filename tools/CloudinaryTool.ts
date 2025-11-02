import { v2 as cloudinary } from 'cloudinary'

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

export class CloudinaryTool {
  /**
   * Upload an image to Cloudinary
   */
  async uploadImage(
    imageBase64: string,
    folder: string = 'pitchcraft',
    publicId?: string
  ): Promise<{ url: string; public_id: string }> {
    try {
      const result = await cloudinary.uploader.upload(imageBase64, {
        folder,
        public_id: publicId,
        resource_type: 'image',
      })

      return {
        url: result.secure_url,
        public_id: result.public_id,
      }
    } catch (error: any) {
      throw new Error(`Failed to upload image to Cloudinary: ${error.message}`)
    }
  }

  /**
   * Upload image from URL
   */
  async uploadImageFromUrl(
    imageUrl: string,
    folder: string = 'pitchcraft',
    publicId?: string
  ): Promise<{ url: string; public_id: string }> {
    try {
      const result = await cloudinary.uploader.upload(imageUrl, {
        folder,
        public_id: publicId,
        resource_type: 'image',
      })

      return {
        url: result.secure_url,
        public_id: result.public_id,
      }
    } catch (error: any) {
      throw new Error(`Failed to upload image from URL: ${error.message}`)
    }
  }

  /**
   * Delete an image from Cloudinary
   */
  async deleteImage(publicId: string): Promise<void> {
    try {
      await cloudinary.uploader.destroy(publicId)
    } catch (error: any) {
      throw new Error(`Failed to delete image: ${error.message}`)
    }
  }

  /**
   * Generate image URL with transformations
   */
  generateImageUrl(publicId: string, transformations?: any): string {
    return cloudinary.url(publicId, {
      secure: true,
      ...transformations,
    })
  }
}

