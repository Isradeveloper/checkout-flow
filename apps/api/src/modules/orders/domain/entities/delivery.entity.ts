export class Delivery {
  id: number;
  uid: string;
  orderId: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  identificationTypeCode: string;
  identificationNumber: string;
  address: string;
  city: string;
  state: string | null;
  zip: string | null;
  country: string | null;
  createdAt: Date;
  updatedAt: Date;
}
