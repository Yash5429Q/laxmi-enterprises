import type { Product } from '../types';
export const activeProducts = (products: Product[]) => products.filter(p => !p.archived);
export function setProductArchived(products: Product[], id: string, archived: boolean): Product[] {
 const product = products.find(p => p.id === id);
 if (!product) throw Error('Product not found.');
 return products.map(p => p.id === id ? {...p, archived} : p);
}
