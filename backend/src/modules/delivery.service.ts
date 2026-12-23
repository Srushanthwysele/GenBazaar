import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class DeliveryService {
  constructor(private readonly config: ConfigService) {}

  options(pinCode?: string) {
    const pins = this.serviceablePins();
    const normalizedPin = pinCode?.trim() ?? '';
    const configured = pins.size > 0;
    const serviceable = /^\d{6}$/.test(normalizedPin) && pins.has(normalizedPin);

    return {
      configured,
      serviceable,
      estimatedDays: serviceable ? this.estimatedDays() : null,
      fee: serviceable ? this.fee() : null,
      message: !configured
        ? 'Delivery coverage has not been configured.'
        : !/^\d{6}$/.test(normalizedPin)
          ? 'Enter a valid six-digit PIN code.'
          : !serviceable
            ? 'Delivery is not available for this PIN code.'
            : '',
    };
  }

  getEstimatedDays() {
    return this.estimatedDays();
  }

  private serviceablePins() {
    return new Set(
      (this.config.get<string>('DELIVERY_SERVICEABLE_PINCODES') ?? '')
        .split(',')
        .map((pin) => pin.trim())
        .filter((pin) => /^\d{6}$/.test(pin)),
    );
  }

  private fee() {
    const fee = Number(this.config.get<string>('DELIVERY_FEE_INR') ?? 0);
    return Number.isFinite(fee) && fee >= 0 ? fee : 0;
  }

  private estimatedDays() {
    const days = Number(this.config.get<string>('DELIVERY_ESTIMATE_DAYS') ?? 5);
    return Number.isInteger(days) && days > 0 ? days : 5;
  }
}
