import { Injectable, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { Product } from './products.entity';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,

    @Inject(CACHE_MANAGER)
    private cacheManager: Cache,
 
    @Inject('RABBITMQ_SERVICE')
    private readonly client: ClientProxy,
    ){}
  async createProduct(name: string, price: number, qty: number): Promise<Product> {
    const product = this.productRepo.create({ name, price, qty });
    const saved = await this.productRepo.save(product);

    // simpan ke Redis juga setelah create
    const cacheKey = `product:${saved.id}`;
    await this.cacheManager.set(cacheKey, JSON.stringify(saved), 60000);
    console.log(`✅ Product disimpan ke Redis dengan key: ${cacheKey}`);
     
  // ✅ emit event product.created ke RabbitMQ
    this.client.emit('product.created', {
      id: saved.id,
      name: saved.name,
      price: saved.price,
      qty: saved.qty,
      createdAt: saved.createdAt,
    });
    console.log(`📡 Event product.created dikirim ke RabbitMQ`);

    return saved;
  }

  async getProductById(id: number): Promise<Product | null> {
    const cacheKey = `product:${id}`;

    // cek dulu di cache
    const cached = await this.cacheManager.get<string>(cacheKey);
    if (cached) {
    console.log(`👉 Ambil product ${id} dari Redis`);
    return JSON.parse(cached) as Product;
    }

    // kalau belum ada, ambil dari DB
    const product = await this.productRepo.findOneBy({ id });
    if (product) {
      await this.cacheManager.set(cacheKey, product, 60000); // cache 60 detik
      console.log(`✅ Simpan product ${id} ke Redis`);
    }

    return product;
  }

  async reduceQty(productId: number) {
  const product = await this.productRepo.findOneBy({ id: productId });
  if (!product) return;

  if (product.qty > 0) {
    product.qty -= 1;
    await this.productRepo.save(product);

    // update Redis cache supaya stok terbaru
    const cacheKey = `product:${product.id}`;
    await this.cacheManager.set(cacheKey, JSON.stringify(product), 60000);
    console.log(`✅ Qty product ${productId} dikurangi. Sisa: ${product.qty}`);
  }
}

}
