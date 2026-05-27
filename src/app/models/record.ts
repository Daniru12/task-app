export interface Record {
  id: number;
  name: string;
  email: string;
  countryCode: string;
  countryDialCode: string;
  phone: string;
  amount: number;
  isDeleted?: boolean;
  deletedAt?: string;
}