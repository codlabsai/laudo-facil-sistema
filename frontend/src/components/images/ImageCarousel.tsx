'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'

interface ImageData {
  id: string
  url: string
  filename: string
  numero_global: number
  created_at: string
}

interface ImageCarouselProps {
  images: ImageData[]
  initialIndex?: number
  onClose?: () => void
  onDelete?: (imageId: string) => void
  className?: string
}

/**
 * Componente de carrossel de imagens com navegação e controles
 */
export default function ImageCarousel({
  images,
  initialIndex = 0,
  onClose,
  onDelete,
  className = ''
}: ImageCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    setCurrentIndex(initialIndex)
  }, [initialIndex])

  /**
   * Navega para a próxima imagem
   */
  const nextImage = () => {
    setCurrentIndex((prev) => (prev + 1) % images.length)
  }

  /**
   * Navega para a imagem anterior
   */
  const prevImage = () => {
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length)
  }

  /**
   * Manipula teclas do teclado
   */
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowLeft':
          prevImage()
          break
        case 'ArrowRight':
          nextImage()
          break
        case 'Escape':
          onClose?.()
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  /**
   * Manipula a exclusão de imagem
   */
  const handleDelete = () => {
    if (images[currentIndex] && onDelete) {
      const confirmed = window.confirm('Tem certeza que deseja excluir esta imagem?')
      if (confirmed) {
        onDelete(images[currentIndex].id)
        // Ajusta o índice se necessário
        if (currentIndex >= images.length - 1) {
          setCurrentIndex(Math.max(0, images.length - 2))
        }
      }
    }
  }

  if (images.length === 0) {
    return (
      <div className={`flex items-center justify-center h-64 bg-gray-100 rounded-lg ${className}`}>
        <p className="text-gray-500">Nenhuma imagem disponível</p>
      </div>
    )
  }

  const currentImage = images[currentIndex]

  return (
    <div className={`relative bg-black rounded-lg overflow-hidden ${className}`}>
      {/* Header com informações e controles */}
      <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/70 to-transparent p-4">
        <div className="flex justify-between items-center text-white">
          <div>
            <h3 className="font-medium">{currentImage.filename}</h3>
            <p className="text-sm opacity-75">
              Imagem #{currentImage.numero_global} • {currentIndex + 1} de {images.length}
            </p>
          </div>
          <div className="flex gap-2">
            {onDelete && (
              <button
                onClick={handleDelete}
                className="p-2 hover:bg-white/20 rounded-full transition-colors"
                title="Excluir imagem"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
            {onClose && (
              <button
                onClick={onClose}
                className="p-2 hover:bg-white/20 rounded-full transition-colors"
                title="Fechar"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Imagem principal */}
      <div className="relative aspect-video bg-gray-900">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          </div>
        )}
        <Image
          src={currentImage.url}
          alt={currentImage.filename}
          fill
          className="object-contain"
          onLoad={() => setIsLoading(false)}
          onError={() => setIsLoading(false)}
        />
      </div>

      {/* Controles de navegação */}
      {images.length > 1 && (
        <>
          <button
            onClick={prevImage}
            className="absolute left-4 top-1/2 -translate-y-1/2 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors"
            title="Imagem anterior"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={nextImage}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors"
            title="Próxima imagem"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </>
      )}

      {/* Indicadores de posição */}
      {images.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
          {images.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`w-2 h-2 rounded-full transition-colors ${
                index === currentIndex ? 'bg-white' : 'bg-white/50 hover:bg-white/75'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  )
}