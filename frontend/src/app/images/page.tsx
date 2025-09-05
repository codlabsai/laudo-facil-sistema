'use client'

import { ImageGallery } from '@/components/images'

/**
 * Página de demonstração do sistema de imagens
 */
export default function ImagesPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Sistema de Imagens
          </h1>
          <p className="text-gray-600">
            Demonstração dos componentes de upload, galeria e carrossel de imagens.
          </p>
        </div>

        {/* Galeria geral de imagens */}
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Galeria Geral</h2>
          <p className="text-gray-600 mb-6">
            Todas as imagens do sistema com numeração global.
          </p>
          <ImageGallery 
            showUpload={true}
            className="w-full"
          />
        </div>

        {/* Exemplo de galeria para documento específico */}
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h2 className="text-xl font-semibold mb-4">Galeria de Documento</h2>
          <p className="text-gray-600 mb-6">
            Exemplo de galeria vinculada a um documento específico.
            <br />
            <span className="text-sm text-gray-500">
              (Para testar, substitua 'document-id-example' por um ID real de documento)
            </span>
          </p>
          <ImageGallery 
            documentId="document-id-example"
            showUpload={true}
            maxImages={10}
            className="w-full"
          />
        </div>

        {/* Informações sobre os componentes */}
        <div className="mt-8 bg-blue-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">
            Componentes Implementados
          </h3>
          <div className="space-y-3 text-sm text-blue-800">
            <div>
              <strong>ImageUpload:</strong> Upload com drag & drop, validação de tipo e tamanho
            </div>
            <div>
              <strong>ImageCarousel:</strong> Carrossel com navegação por teclado e controles
            </div>
            <div>
              <strong>ImageGallery:</strong> Galeria completa com upload, listagem e carrossel integrados
            </div>
          </div>
        </div>

        {/* Funcionalidades */}
        <div className="mt-6 bg-green-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-green-900 mb-3">
            Funcionalidades
          </h3>
          <ul className="space-y-2 text-sm text-green-800">
            <li>✅ Upload com validação de tipo e tamanho</li>
            <li>✅ Compactação automática no backend</li>
            <li>✅ Numeração global de imagens</li>
            <li>✅ Carrossel com navegação por teclado</li>
            <li>✅ Vinculação de imagens a documentos</li>
            <li>✅ Exclusão de imagens</li>
            <li>✅ Interface responsiva</li>
            <li>🔄 Reordenação de imagens (em desenvolvimento)</li>
          </ul>
        </div>
      </div>
    </div>
  )
}