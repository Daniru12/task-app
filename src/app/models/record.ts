export interface Record {
  id: number;
  name: string;
  email: string;
  countryCode: string;
  countryDialCode: string;
  phone: string;
  amount: number;
  discount: number;         
  discountType: 'Amount' | 'Percentage (%)';  
  discountedAmount: number;
  isDeleted?: boolean;
  deletedAt?: string;

}