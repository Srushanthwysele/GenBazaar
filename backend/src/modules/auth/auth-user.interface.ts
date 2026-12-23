export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'seller' | 'admin';
  adminRole?: string;
  status?: string;
  phoneNumber?: string;
  dateOfBirth?: string | null;
  emailVerified?: boolean;
  businessName?: string;
  sellerType?: string | null;
  verificationStatus?: string;
  signatureStatus?: string;
  selectedProductTypes?: string[];
  addresses?: CustomerAddress[];
}

export interface CustomerAddress {
  id: string;
  house: string;
  street: string;
  landmark: string;
  city: string;
  state: string;
  pinCode: string;
  label?: string;
  isDefault?: boolean;
}
