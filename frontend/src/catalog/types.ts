// Shapes of the catalog API (backend/src/catalog). Field names are in Spanish on purpose:
// they mirror the "productos" collection and the JSON the backend sends.

import type { BusinessStatus } from '../establishments/types';

export type PublicationState = 'borrador' | 'aprobado' | 'publicado';

// What the backend says is still missing before a product can be published
export interface MissingField {
  campo: string;
  mensaje: string;
}

export interface Product {
  _id: string;
  establecimientoId: string;
  nombre: string;
  descripcion?: string;
  categoria?: string;
  precio?: number;
  // Public paths such as "/uploads/productos/abc.jpg" (use photoSrc() to display them)
  fotos: string[];
  origen: 'manual' | 'ia';
  estadoPublicacion: PublicationState;
  activo: boolean;
  fechaCreacion: string;
  fechaActualizacion: string;
}

// A product as listed in the seller panel: it carries what is still missing to publish it
export interface OwnProduct extends Product {
  faltantesParaPublicar: MissingField[];
}

// What the customer sees in the mini-store (public endpoint)
export type PublicProduct = Pick<Product, '_id' | 'nombre' | 'descripcion' | 'categoria' | 'precio' | 'fotos'>;

// Establishment of the signed-in seller (GET /establishments/propios)
export interface OwnEstablishment {
  _id: string;
  nombre: string;
  // Status of the business (the "pulso"), shown as a dot in the sidebar
  estadoNegocio: BusinessStatus;
}

// Fields of the create form. "precio" is the digits typed by the user ("" = not set)
export interface CreateProductInput {
  establecimientoId: string;
  nombre: string;
  descripcion: string;
  categoria: string;
  precio: string;
  fotos: File[];
}

// Only the fields that changed are sent when editing
export interface UpdateProductInput {
  cambios: Partial<Pick<CreateProductInput, 'nombre' | 'descripcion' | 'categoria' | 'precio'>>;
  nuevasFotos: File[];
  fotosEliminar: string[];
}

export interface SaveProductResponse {
  mensaje: string;
  producto: Product;
  faltantesParaPublicar: MissingField[];
}

export interface ListProductsResponse {
  mensaje?: string;
  total: number;
  listosParaPublicar: number;
  productos: OwnProduct[];
}

export interface GetProductResponse {
  producto: Product;
  faltantesParaPublicar: MissingField[];
}

export interface PublishProductResponse {
  mensaje: string;
  producto: Product;
}

export interface PublishCatalogResponse {
  mensaje: string;
  productosPublicados: number;
}

// Answer of a rejected "publish the whole catalog": the products that are not complete yet
export interface IncompleteProduct {
  id: string;
  nombre: string;
  errores: MissingField[];
}

export interface ListPublishedResponse {
  mensaje?: string;
  total: number;
  productos: PublicProduct[];
}
