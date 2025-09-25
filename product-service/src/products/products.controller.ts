import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ProductsService } from './products.service';
import { Product } from './products.entity';
import { CreateProductDto } from './create-product.dto';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}


  @Post()
  async create(@Body() body: CreateProductDto): Promise<Product> {
    // Tetap hanya call service
    return this.productsService.createProduct(body.name, body.price, body.qty);
  }

  @Get(':id')
  async getById(@Param('id') id: string): Promise<Product | null> {
    return this.productsService.getProductById(Number(id));
  }
}
