'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { supabase } from '@/lib/supabase'
import ImageUpload from './ImageUpload'
import ImageCarousel from './ImageCarousel'

interface ImageData {
  id: string
  url: string
  filename: string
  numero_global: number
  created_at: string
}

interface ImageGalleryProps {
  documentId?: string
  className?: string
  showUpload?: boolean
  maxImages?: number
}

/**
 * Componente de galeria de imagens com upload, listagem e carrossel
 */
export default function ImageGallery({
  documentId,
  className = '',
  showUpload = true,
  maxImages
}: ImageGalleryProps) {
  const [images, setImages] = useState<ImageData[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null)
  const [isReordering, setIsReordering] = useState(false)

  /**
   * Carrega as imagens do backend
   */
  const loadImages = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('Usuário não autenticado')
      }

      const url = documentId 
        ? `http://localhost:3001/documents/${documentId}/images`
        : 'http://localhost:3001/images'

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${session.access_token}`
        }
      })

      if (!response.ok) {
        throw new Error('Erro ao carregar imagens')
      }

      const data = await response.json()
      setImages(data)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido'
      setError(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadImages()
  }, [documentId])

  /**
   * Manipula o sucesso do upload
   */
  const handleUploadSuccess = async (imageId: string, imageUrl: string) => {
    // Se há um documento específico, vincula a imagem
    if (documentId) {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session) return

        await fetch(`http://localhost:3001/documents/${documentId}/images`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ image_id: imageId })
        })
      } catch (error) {
        console.error('Erro ao vincular imagem ao documento:', error)
      }
    }

    // Recarrega a lista de imagens
    await loadImages()
  }

  /**
   * Manipula erros de upload
   */
  const handleUploadError = (error: string) => {
    setError(error)
  }

  /**
   * Remove uma imagem
   */
  const handleDeleteImage = async (imageId: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return

      const response = await fetch(`http://localhost:3001/images/${imageId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.access_token}`
        }
      })

      if (!response.ok) {
        throw new Error('Erro ao excluir imagem')
      }

      // Remove da lista local
      setImages(prev => prev.filter(img => img.id !== imageId))
      setSelectedImageIndex(null)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro ao excluir imagem'
      setError(errorMessage)
    }
  }

  /**
   * Reordena as imagens do documento
   */
  const handleReorderImages = async (newOrder: string[]) => {
    if (!documentId) return

    try {
      setIsReordering(true)
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return

      const response = await fetch(`http://localhost:3001/documents/${documentId}/images/reorder`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ image_ids: newOrder })
      })

      if (!response.ok) {
        throw new Error('Erro ao reordenar imagens')
      }

      await loadImages()
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Erro ao reordenar imagens'
      setError(errorMessage)
    } finally {
      setIsReordering(false)
    }
  }

  /**
   * Abre o carrossel na imagem selecionada
   */
  const openCarousel = (index: number) => {
    setSelectedImageIndex(index)
  }

  /**
   * Fecha o carrossel
   */
  const closeCarousel = () => {
    setSelectedImageIndex(null)
  }

  const canUpload = showUpload && (!maxImages || images.length < maxImages)

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Upload de imagens */}
      {canUpload && (
        <ImageUpload
          onUploadSuccess={handleUploadSuccess}
          onUploadError={handleUploadError}
          className="mb-4"
        />
      )}

      {/* Mensagem de erro */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex">
            <svg className="w-5 h-5 text-red-400 mr-2 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <h3 className="text-sm font-medium text-red-800">Erro</h3>
              <p className="text-sm text-red-700 mt-1">{error}</p>
            </div>
          </div>
          <button
            onClick={() => setError(null)}
            className="mt-2 text-sm text-red-600 hover:text-red-800 underline"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      )}

      {/* Grid de imagens */}
      {!isLoading && images.length > 0 && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium">
              Imagens ({images.length})
            </h3>
            {documentId && images.length > 1 && (
              <button
                onClick={() => {
                  // Implementar modo de reordenação
                  console.log('Modo de reordenação não implementado ainda')
                }}
                disabled={isReordering}
                className="text-sm text-blue-600 hover:text-blue-800 disabled:opacity-50"
              >
                {isReordering ? 'Reordenando...' : 'Reordenar'}
              </button>
            )}
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {images.map((image, index) => (
              <div
                key={image.id}
                className="relative group cursor-pointer bg-gray-100 rounded-lg overflow-hidden aspect-square"
                onClick={() => openCarousel(index)}
              >
                <Image
                  src={image.url}
                  alt={image.filename}
                  fill
                  className="object-cover transition-transform group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
                <div className="absolute bottom-2 left-2 right-2">
                  <div className="bg-black/70 text-white text-xs px-2 py-1 rounded truncate">
                    #{image.numero_global}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mensagem quando não há imagens */}
      {!isLoading && images.length === 0 && (
        <div className="text-center py-8">
          <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="text-gray-500">Nenhuma imagem encontrada</p>
          {canUpload && (
            <p className="text-sm text-gray-400 mt-1">
              Faça upload da primeira imagem usando o campo acima
            </p>
          )}
        </div>
      )}

      {/* Carrossel modal */}
      {selectedImageIndex !== null && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl max-h-full">
            <ImageCarousel
              images={images}
              initialIndex={selectedImageIndex}
              onClose={closeCarousel}
              onDelete={handleDeleteImage}
              className="w-full h-full"
            />
          </div>
        </div>
      )}
    </div>
  )
}