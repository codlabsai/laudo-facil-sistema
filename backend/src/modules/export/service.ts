import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell, WidthType, ImageRun, Header, Footer } from 'docx';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import { ExportOptions, ExportFormat, ExportResponse, FILE_EXTENSIONS, CONTENT_TYPES } from './dto';
import * as documentsRepository from '../documents/repository';
import * as imagesRepository from '../images/repository';
import { AppError } from '../../shared/errors';
import { dateToExtensoPTBR } from '../../shared/dateExtenso';
import fs from 'fs/promises';
import path from 'path';

// Tipos para o service de exportação
interface DocumentWithSections {
  id: string;
  titulo: string;
  publico: boolean;
  status: string;
  owner_user_id: string;
  created_at: string;
  updated_at: string;
  sections?: DocumentSection[];
}

interface DocumentSection {
  id: string;
  nivel: number;
  titulo: string;
  descricao: string;
  ordem: number;
  parent_id?: string;
  document_id: string;
  created_at: string;
  updated_at: string;
}

interface ImageRecord {
  id: string;
  filename: string;
  original_filename: string;
  file_size: number;
  mime_type: string;
  storage_path: string;
  owner_user_id: string;
  compressed: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Interface para dados estruturados do documento
 */
interface DocumentData {
  document: DocumentWithSections;
  images: ImageRecord[];
  processedSections: ProcessedSection[];
}

/**
 * Interface para seção processada com numeração
 */
interface ProcessedSection {
  id: string;
  titulo: string;
  conteudo: string;
  numero: string;
  nivel: number;
  parent_id: string | null;
  children: ProcessedSection[];
  images: ImageRecord[];
}

/**
 * Service principal para exportação de documentos
 */
export class ExportService {
  /**
   * Exporta um documento no formato especificado
   */
  async exportDocument(
    documentId: string,
    options: ExportOptions,
    userId: string
  ): Promise<{ buffer: Buffer; response: ExportResponse }> {
    // Buscar dados do documento
    const documentData = await this.getDocumentData(documentId, userId);
    
    // Gerar arquivo baseado no formato
    let buffer: Buffer;
    switch (options.format) {
      case ExportFormat.DOCX:
        buffer = await this.generateDOCX(documentData, options);
        break;
      case ExportFormat.ODT:
        buffer = await this.generateODT(documentData, options);
        break;
      case ExportFormat.PDF:
        buffer = await this.generatePDF(documentData, options);
        break;
      default:
        throw new AppError('Formato de exportação não suportado', 400);
    }

    // Gerar nome do arquivo
    const filename = this.generateFilename(documentData.document, options.format);
    
    const response: ExportResponse = {
      filename,
      content_type: CONTENT_TYPES[options.format],
      size: buffer.length,
      generated_at: new Date()
    };

    return { buffer, response };
  }

  /**
   * Busca e estrutura os dados do documento
   */
  private async getDocumentData(documentId: string, userId: string): Promise<DocumentData> {
    // Buscar documento com seções
    const document = await documentsRepository.readWithSections(documentId);
    if (!document || document.owner_user_id !== userId) {
      throw new AppError('Documento não encontrado', 404);
    }

    // Buscar imagens do documento
    const images = await imagesRepository.listDocumentImages(documentId);

    // Processar seções com numeração hierárquica
    const processedSections = this.processSections(document.sections || [], images);

    return {
      document,
      images: images.map(img => img.image), // Extrair apenas os dados da imagem
      processedSections
    };
  }

  /**
   * Processa seções com numeração hierárquica
   */
  private processSections(sections: any[], images: ImageRecord[]): ProcessedSection[] {
    const sectionMap = new Map<string, ProcessedSection>();
    const rootSections: ProcessedSection[] = [];

    // Primeiro passo: criar mapa de seções
    sections.forEach(section => {
      // Buscar imagens da seção (as imagens vêm do listDocumentImages que retorna document_images)
      const sectionImages = []; // Por enquanto vazio, precisa ajustar a busca de imagens por seção
      
      const processedSection: ProcessedSection = {
        id: section.id,
        titulo: section.titulo,
        conteudo: section.conteudo || '',
        numero: '',
        nivel: 0,
        parent_id: section.parent_id,
        children: [],
        images: sectionImages
      };
      
      sectionMap.set(section.id, processedSection);
    });

    // Segundo passo: construir hierarquia
    sectionMap.forEach(section => {
      if (section.parent_id) {
        const parent = sectionMap.get(section.parent_id);
        if (parent) {
          parent.children.push(section);
          section.nivel = parent.nivel + 1;
        }
      } else {
        rootSections.push(section);
      }
    });

    // Terceiro passo: gerar numeração
    this.generateSectionNumbers(rootSections);

    return rootSections;
  }

  /**
   * Gera numeração hierárquica para as seções
   */
  private generateSectionNumbers(sections: ProcessedSection[], prefix = ''): void {
    sections.forEach((section, index) => {
      const number = index + 1;
      section.numero = prefix ? `${prefix}.${number}` : number.toString();
      
      if (section.children.length > 0) {
        this.generateSectionNumbers(section.children, section.numero);
      }
    });
  }

  /**
   * Gera arquivo DOCX
   */
  private async generateDOCX(data: DocumentData, options: ExportOptions): Promise<Buffer> {
    const children: any[] = [];

    // Cabeçalho do documento
    children.push(
      new Paragraph({
        text: data.document.titulo,
        heading: HeadingLevel.TITLE,
        alignment: AlignmentType.CENTER
      })
    );

    // Data de geração
    children.push(
      new Paragraph({
        text: `Gerado em: ${dateToExtensoPTBR(new Date().toISOString())}`,
        alignment: AlignmentType.RIGHT
      })
    );

    children.push(new Paragraph({ text: '' })); // Linha em branco

    // Sumário (se habilitado)
    if (options.include_summary) {
      children.push(
        new Paragraph({
          text: 'Sumário',
          heading: HeadingLevel.HEADING_1
        })
      );
      
      this.addSummaryToDOCX(children, data.processedSections);
      children.push(new Paragraph({ text: '' })); // Linha em branco
    }

    // Conteúdo das seções
    await this.addSectionsToDOCX(children, data.processedSections, options);

    const doc = new Document({
      sections: [{
        properties: {
          page: {
            margin: {
              top: options.margin_top * 56.7, // Converter mm para twips
              bottom: options.margin_bottom * 56.7,
              left: options.margin_left * 56.7,
              right: options.margin_right * 56.7
            }
          }
        },
        headers: options.header_text ? {
          default: new Header({
            children: [new Paragraph({
              text: options.header_text,
              alignment: AlignmentType.CENTER
            })]
          })
        } : undefined,
        footers: options.footer_text || options.page_numbering ? {
          default: new Footer({
            children: [new Paragraph({ 
              text: [options.footer_text, options.page_numbering ? 'Página {PAGE_NUM}' : ''].filter(Boolean).join(' - '),
              alignment: AlignmentType.CENTER
            })]
          })
        } : undefined,
        children
      }]
    });

    return await Packer.toBuffer(doc);
  }

  /**
   * Adiciona sumário ao documento DOCX
   */
  private addSummaryToDOCX(children: any[], sections: ProcessedSection[]): void {
    sections.forEach(section => {
      children.push(
        new Paragraph({
          text: `${section.numero}. ${section.titulo}`,
          tabStops: [{
            type: 'right',
            position: 9000
          }]
        })
      );
      
      if (section.children.length > 0) {
        this.addSummaryToDOCX(children, section.children);
      }
    });
  }

  /**
   * Adiciona seções ao documento DOCX
   */
  private async addSectionsToDOCX(children: any[], sections: ProcessedSection[], options: ExportOptions): Promise<void> {
    for (const section of sections) {
      // Título da seção
      const headingLevels = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4, HeadingLevel.HEADING_5, HeadingLevel.HEADING_6];
      const headingLevel = headingLevels[Math.min(section.nivel, 5)];
      children.push(
        new Paragraph({
          text: `${section.numero}. ${section.titulo}`,
          heading: headingLevel
        })
      );

      // Conteúdo da seção
      if (section.conteudo) {
        const paragraphs = section.conteudo.split('\n').filter(p => p.trim());
        paragraphs.forEach(paragraph => {
          children.push(
            new Paragraph({
              text: paragraph,
              spacing: { after: 200 }
            })
          );
        });
      }

      // Processar seções filhas
      if (section.children.length > 0) {
        await this.addSectionsToDOCX(children, section.children, options);
      }

      children.push(new Paragraph({ text: '' })); // Linha em branco
    }
  }

  /**
   * Gera arquivo PDF
   */
  private async generatePDF(data: DocumentData, options: ExportOptions): Promise<Buffer> {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // Configurar margens
    const margins = {
      top: options.margin_top,
      bottom: options.margin_bottom,
      left: options.margin_left,
      right: options.margin_right
    };

    let yPosition = margins.top;
    const pageHeight = 297; // A4 height in mm
    const pageWidth = 210; // A4 width in mm
    const contentWidth = pageWidth - margins.left - margins.right;

    // Título
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    const titleLines = doc.splitTextToSize(data.document.titulo, contentWidth);
    titleLines.forEach((line: string) => {
      if (yPosition > pageHeight - margins.bottom) {
        doc.addPage();
        yPosition = margins.top;
      }
      doc.text(line, margins.left, yPosition);
      yPosition += 8;
    });

    yPosition += 5;

    // Data
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Gerado em: ${dateToExtensoPTBR(new Date().toISOString())}`, pageWidth - margins.right, yPosition, { align: 'right' });
    yPosition += 10;

    // Sumário
    if (options.include_summary) {
      yPosition = this.addPDFSummary(doc, data.processedSections, yPosition, margins, pageHeight, contentWidth);
    }

    // Seções
    yPosition = await this.addPDFSections(doc, data.processedSections, yPosition, margins, pageHeight, contentWidth, options);

    // Numeração de páginas
    if (options.page_numbering) {
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(10);
        doc.text(`Página ${i} de ${pageCount}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
      }
    }

    return Buffer.from(doc.output('arraybuffer'));
  }

  /**
   * Adiciona sumário ao PDF
   */
  private addPDFSummary(doc: jsPDF, sections: ProcessedSection[], yPosition: number, margins: any, pageHeight: number, contentWidth: number): number {
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Sumário', margins.left, yPosition);
    yPosition += 10;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');

    const addSummaryItems = (items: ProcessedSection[], indent = 0) => {
      items.forEach(section => {
        if (yPosition > pageHeight - margins.bottom) {
          doc.addPage();
          yPosition = margins.top;
        }
        
        const indentText = '  '.repeat(indent);
        doc.text(`${indentText}${section.numero}. ${section.titulo}`, margins.left, yPosition);
        yPosition += 5;
        
        if (section.children.length > 0) {
          addSummaryItems(section.children, indent + 1);
        }
      });
    };

    addSummaryItems(sections);
    return yPosition + 10;
  }

  /**
   * Adiciona seções ao PDF
   */
  private async addPDFSections(doc: jsPDF, sections: ProcessedSection[], yPosition: number, margins: any, pageHeight: number, contentWidth: number, options: ExportOptions): Promise<number> {
    for (const section of sections) {
      // Título da seção
      const fontSize = Math.max(14 - section.nivel, 10);
      doc.setFontSize(fontSize);
      doc.setFont('helvetica', 'bold');
      
      if (yPosition > pageHeight - margins.bottom) {
        doc.addPage();
        yPosition = margins.top;
      }
      
      doc.text(`${section.numero}. ${section.titulo}`, margins.left, yPosition);
      yPosition += fontSize * 0.5 + 5;

      // Conteúdo da seção
      if (section.conteudo) {
        doc.setFontSize(options.font_size);
        doc.setFont('helvetica', 'normal');
        
        const contentLines = doc.splitTextToSize(section.conteudo, contentWidth);
        contentLines.forEach((line: string) => {
          if (yPosition > pageHeight - margins.bottom) {
            doc.addPage();
            yPosition = margins.top;
          }
          doc.text(line, margins.left, yPosition);
          yPosition += 5;
        });
      }

      // Processar seções filhas
      if (section.children.length > 0) {
        yPosition = await this.addPDFSections(doc, section.children, yPosition, margins, pageHeight, contentWidth, options);
      }

      yPosition += 5; // Espaço entre seções
    }

    return yPosition;
  }

  /**
   * Gera arquivo ODT (simplificado)
   */
  private async generateODT(data: DocumentData, options: ExportOptions): Promise<Buffer> {
    // Implementação simplificada do ODT usando texto simples
    let content = `${data.document.titulo}\n\n`;
    content += `Gerado em: ${dateToExtensoPTBR(new Date().toISOString())}\n\n`;
    
    if (options.include_summary) {
      content += 'Sumário\n';
      content += this.generateTextSummary(data.processedSections);
      content += '\n';
    }
    
    content += this.generateTextSections(data.processedSections);
    
    return Buffer.from(content, 'utf-8');
  }

  /**
   * Gera sumário em texto simples
   */
  private generateTextSummary(sections: ProcessedSection[]): string {
    let summary = '';
    
    const addSummaryItems = (items: ProcessedSection[], indent = 0) => {
      items.forEach(section => {
        const indentText = '  '.repeat(indent);
        summary += `${indentText}${section.numero}. ${section.titulo}\n`;
        
        if (section.children.length > 0) {
          addSummaryItems(section.children, indent + 1);
        }
      });
    };
    
    addSummaryItems(sections);
    return summary;
  }

  /**
   * Gera seções em texto simples
   */
  private generateTextSections(sections: ProcessedSection[]): string {
    let content = '';
    
    const addSections = (items: ProcessedSection[]) => {
      items.forEach(section => {
        content += `${section.numero}. ${section.titulo}\n`;
        
        if (section.conteudo) {
          content += `${section.conteudo}\n\n`;
        }
        
        if (section.children.length > 0) {
          addSections(section.children);
        }
      });
    };
    
    addSections(sections);
    return content;
  }

  /**
   * Gera nome do arquivo baseado no documento e formato
   */
  private generateFilename(document: DocumentWithSections, format: ExportFormat): string {
    const sanitizedTitle = document.titulo
      .replace(/[^a-zA-Z0-9\s-_]/g, '')
      .replace(/\s+/g, '_')
      .toLowerCase();
    
    const timestamp = new Date().toISOString().slice(0, 10);
    return `${sanitizedTitle}_${timestamp}${FILE_EXTENSIONS[format]}`;
  }
}

// Instância singleton do service
export const exportService = new ExportService();
