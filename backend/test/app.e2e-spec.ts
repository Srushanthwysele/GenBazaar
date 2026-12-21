import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/database/prisma.service';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        inventoryReservation: {
          findMany: jest.fn().mockResolvedValue([]),
        },
      })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('requires authentication to deactivate a customer account', () => {
    return request(app.getHttpServer())
      .post('/customers/me/deactivate')
      .send({ currentPassword: 'CurrentPassword123!' })
      .expect(401);
  });

  it('requires authentication to delete a customer account', () => {
    return request(app.getHttpServer())
      .delete('/customers/me/account')
      .send({ currentPassword: 'CurrentPassword123!', confirmation: 'DELETE' })
      .expect(401);
  });

  it('requires authentication to access seller inventory', () => {
    return request(app.getHttpServer()).get('/seller/inventory').expect(401);
  });

  it('requires authentication to create a checkout', () => {
    return request(app.getHttpServer())
      .post('/checkout')
      .send({
        addressId: '00000000-0000-4000-8000-000000000001',
        items: [
          {
            productId: '00000000-0000-4000-8000-000000000002',
            quantity: 1,
          },
        ],
      })
      .expect(401);
  });

  it('requires authentication to read a cart', () => {
    return request(app.getHttpServer()).get('/cart').expect(401);
  });

  it('requires authentication to add a cart item', () => {
    return request(app.getHttpServer())
      .post('/cart/items')
      .send({
        productId: '00000000-0000-4000-8000-000000000002',
        quantity: 1,
      })
      .expect(401);
  });

  it('requires authentication to synchronize a guest cart', () => {
    return request(app.getHttpServer())
      .post('/cart/sync')
      .send({
        items: [
          {
            productId: '00000000-0000-4000-8000-000000000002',
            quantity: 1,
          },
        ],
      })
      .expect(401);
  });

  it('requires authentication to clear a cart', () => {
    return request(app.getHttpServer())
      .delete('/cart')
      .send({ expectedCartUpdatedAt: '2026-12-21T10:00:00.000Z' })
      .expect(401);
  });

  afterEach(async () => {
    await app.close();
  });
});
