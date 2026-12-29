import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { resolve } from 'node:path';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseUnavailableExceptionFilter } from './database/database-unavailable.filter';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './modules/auth.module';
import { UsersModule } from './modules/users.module';
import { RolesModule } from './modules/roles.module';
import { CustomersModule } from './modules/customers.module';
import { SellersModule } from './modules/sellers.module';
import { BusinessesModule } from './modules/businesses.module';
import { VerificationModule } from './modules/verification.module';
import { CategoriesModule } from './modules/categories.module';
import { ProductsModule } from './modules/products.module';
import { InventoryModule } from './modules/inventory.module';
import { MediaModule } from './modules/media.module';
import { CartModule } from './modules/cart.module';
import { CheckoutModule } from './modules/checkout.module';
import { OrdersModule } from './modules/orders.module';
import { PaymentsModule } from './modules/payments.module';
import { SubscriptionsModule } from './modules/subscriptions.module';
import { DeliveryModule } from './modules/delivery.module';
import { ReviewsModule } from './modules/reviews.module';
import { ComplaintsModule } from './modules/complaints.module';
import { NotificationsModule } from './modules/notifications.module';
import { AdminModule } from './modules/admin.module';
import { HealthModule } from './health/health.module';
import { VirtualTryOnModule } from './modules/virtual-try-on.module';
import { ShoppingGroupsModule } from './modules/shopping-groups.module';
import { validateEnvironment } from './environment';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        resolve(__dirname, '../../.env.local'),
        resolve(__dirname, '../../.env'),
      ],
      validate: validateEnvironment,
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    DatabaseModule,
    AuthModule,
    UsersModule,
    RolesModule,
    CustomersModule,
    SellersModule,
    BusinessesModule,
    VerificationModule,
    CategoriesModule,
    ProductsModule,
    InventoryModule,
    MediaModule,
    CartModule,
    CheckoutModule,
    OrdersModule,
    PaymentsModule,
    SubscriptionsModule,
    DeliveryModule,
    ReviewsModule,
    ComplaintsModule,
    NotificationsModule,
    AdminModule,
    HealthModule,
    VirtualTryOnModule,
    ShoppingGroupsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: DatabaseUnavailableExceptionFilter },
  ],
})
export class AppModule {}
