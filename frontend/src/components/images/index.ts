// Exportações dos componentes de imagens
export { default as ImageUpload } from './ImageUpload'
export { default as ImageCarousel } from './ImageCarousel'
export { default as ImageGallery } from './ImageGallery'

// Tipos compartilhados
export interface ImageData {
  id: string
  url: string
  filename: string
  numero_global: number
  created_at: string
}

export interface ImageUploadProps {
  onUploadSuccess?: (imageId: string, imageUrl: string) => void
  onUploadError?: (error: string) => void
  accept?: string
  maxSize?: number
  className?: string
}

export interface ImageCarouselProps {
  images: ImageData[]
  initialIndex?: number
  onClose?: () => void
  onDelete?: (imageId: string) => void
  className?: string
}

export interface ImageGalleryProps {
  documentId?: string
  className?: string
  showUpload?: boolean
  maxImages?: number
}