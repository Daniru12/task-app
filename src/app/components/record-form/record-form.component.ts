import { Component, OnInit } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import { RecordService } from '../../services/record.service';

type CountryOption = {
  code: string;
  name: string;
  dialCode: string;
  phoneLength: number;
  flag: string;
};

@Component({
  selector: 'app-record-form',
  templateUrl: './record-form.component.html'
})
export class RecordFormComponent implements OnInit {
  submitted = false;
  errorMsg = '';
  editingId: number | null = null;
  private draftKey = 'recordFormDraft';
  private draftValue: Partial<Record<string, unknown>> | null = null;

  countries: CountryOption[] = [
    { code: 'US', name: 'United States', dialCode: '+1', phoneLength: 10, flag: '🇺🇸' },
    { code: 'GB', name: 'United Kingdom', dialCode: '+44', phoneLength: 10, flag: '🇬🇧' },
    { code: 'IN', name: 'India', dialCode: '+91', phoneLength: 10, flag: '🇮🇳' },
    { code: 'LK', name: 'Sri Lanka', dialCode: '+94', phoneLength: 9, flag: '🇱🇰' },
    { code: 'CA', name: 'Canada', dialCode: '+1', phoneLength: 10, flag: '🇨🇦' },
    { code: 'AU', name: 'Australia', dialCode: '+61', phoneLength: 9, flag: '🇦🇺' }
  ];

  form = new FormGroup({
    name: new FormControl('', [Validators.required, Validators.minLength(2)]),
    email: new FormControl('', [
      Validators.required,
      Validators.pattern(/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/),
      this.uniqueEmailValidator()
    ]),
    country: new FormControl(this.countries[0]?.code ?? '', Validators.required),
    phone: new FormControl('', [
      Validators.required,
      Validators.pattern(/^\d+$/),
      this.phoneLengthValidator(this.countries),
      this.uniquePhoneValidator(this.countries)
    ]),
    amount: new FormControl(null, [Validators.required, Validators.min(0), Validators.max(1000000)]),
    discount: new FormControl(0, [Validators.required, Validators.min(0), Validators.max(1000000), this.discountValidator()]),
    discountType: new FormControl('Amount', Validators.required)
  });

  constructor(private svc: RecordService) {}

  ngOnInit(): void {
    const savedDraft = localStorage.getItem(this.draftKey);
    if (savedDraft) {
      try {
        this.draftValue = JSON.parse(savedDraft);
        if (this.draftValue) {
          this.form.patchValue(this.draftValue);
        }
      } catch {
        this.draftValue = null;
      }
    }

    this.form.get('country')?.valueChanges.subscribe(() => {
      this.form.get('phone')?.updateValueAndValidity({ onlySelf: true });
    });

    this.form.get('discountType')?.valueChanges.subscribe(() => {
      this.form.get('discount')?.updateValueAndValidity({ onlySelf: true });
    });

    this.form.valueChanges.subscribe(() => {
      if (this.editingId !== null) return;
      const draft = this.form.getRawValue();
      localStorage.setItem(this.draftKey, JSON.stringify(draft));
      this.draftValue = draft as Partial<Record<string, unknown>>;
    });

    this.svc.editing$.subscribe(record => {
      if (record) {
        this.editingId = record.id;
        this.form.patchValue({
          name: record.name,
          email: record.email,
          country: record.countryCode,
          phone: record.phone,
          amount: record.amount,
          discount: record.discount ?? 0,
          discountType: record.discountType ?? 'Amount'
        });
        return;
      }

      this.editingId = null;
      if (this.draftValue) {
        this.form.patchValue(this.draftValue);
        return;
      }

      this.form.reset({
        country: this.countries[0]?.code ?? '',
        discount: 0,
        discountType: 'Amount'
      });
    });
  }

  get f() { return this.form.controls; }

  get isEditing(): boolean {
    return this.editingId !== null;
  }

  get selectedCountry(): CountryOption | undefined {
    const code = this.f.country.value;
    return this.countries.find(country => country.code === code);
  }

  get previewName(): string {
    return String(this.f.name.value ?? '').trim();
  }

  get previewEmail(): string {
    return String(this.f.email.value ?? '').trim();
  }

  get previewPhone(): string {
    return String(this.f.phone.value ?? '').trim();
  }

  get previewAmount(): number {
    return Number(this.f.amount.value ?? 0);
  }

  get previewDiscount(): number {
    return Number(this.f.discount.value ?? 0);
  }

  get previewDiscountType(): 'Amount' | 'Percentage (%)' {
    return (this.f.discountType.value as 'Amount' | 'Percentage (%)') ?? 'Amount';
  }

  get previewDiscountApplied(): number {
    if (this.previewDiscountType === 'Percentage (%)') {
      return (this.previewAmount * this.previewDiscount) / 100;
    }

    return this.previewDiscount;
  }

  get previewDiscountedAmount(): number {
    return this.computeDiscountedAmount(this.previewAmount, this.previewDiscount, this.previewDiscountType);
  }

  private phoneLengthValidator(countries: CountryOption[]): ValidatorFn {
    return (control: AbstractControl) => {
      const rawValue = String(control.value ?? '');
      const digits = rawValue.trim();
      const countryCode = control.parent?.get('country')?.value;
      const country = countries.find(item => item.code === countryCode);

      if (!digits || !country) return null;
      if (digits.length > country.phoneLength) {
        return { phoneTooLong: { required: country.phoneLength, actual: digits.length } };
      }

      if (digits.length < country.phoneLength) {
        return { phoneTooShort: { required: country.phoneLength, actual: digits.length } };
      }

      return null;
    };
  }

  private uniqueEmailValidator(): ValidatorFn {
    return (control: AbstractControl) => {
      const value = String(control.value ?? '').trim().toLowerCase();
      if (!value) return null;

      const exists = this.svc.records$.value.some(record =>
        record.id !== this.editingId &&
        String(record.email).trim().toLowerCase() === value
      );

      return exists ? { duplicateEmail: true } : null;
    };
  }

  private uniquePhoneValidator(countries: CountryOption[]): ValidatorFn {
    return (control: AbstractControl) => {
      const digits = String(control.value ?? '').trim();
      if (!digits) return null;

      const countryCode = control.parent?.get('country')?.value;
      const country = countries.find(item => item.code === countryCode);
      if (!country || digits.length !== country.phoneLength) return null;

      const exists = this.svc.records$.value.some(record =>
        record.id !== this.editingId &&
        record.countryDialCode === country.dialCode && String(record.phone).trim() === digits
      );

      return exists ? { duplicatePhone: true } : null;
    };
  }

  private discountValidator(): ValidatorFn {
    return (control: AbstractControl) => {
      const rawValue = control.value;
      if (rawValue === null || rawValue === undefined || rawValue === '') return null;

      const value = Number(rawValue);
      if (Number.isNaN(value)) return { notNumber: true };

      const discountType = control.parent?.get('discountType')?.value;
      if (discountType === 'Percentage (%)' && value > 100) {
        return { percentTooHigh: true };
      }

      return null;
    };
  }

  private computeDiscountedAmount(amount: number, discount: number, type: 'Amount' | 'Percentage (%)'): number {
    if (type === 'Percentage (%)') {
      return Math.max(0, amount - (amount * discount / 100));
    }

    return Math.max(0, amount - discount);
  }

  submit(): void {
    this.submitted = true;
    this.errorMsg = '';
    if (this.form.invalid) return;

    const email = this.f.email.value;

    this.svc.isEmailTaken(email, this.editingId ?? undefined).subscribe(taken => {
      if (taken) {
        this.errorMsg = 'Email address already exists.';
        return;
      }

      const country = this.selectedCountry;
      const amount = Number(this.f.amount.value ?? 0);
      const discount = Number(this.f.discount.value ?? 0);
      const discountType = this.f.discountType.value as 'Amount' | 'Percentage (%)';
      const discountedAmount = this.computeDiscountedAmount(amount, discount, discountType);
      const payload = {
        name: this.f.name.value,
        email: this.f.email.value,
        countryCode: country?.code ?? '',
        countryDialCode: country?.dialCode ?? '',
        phone: this.f.phone.value,
        amount,
        discount,
        discountType,
        discountedAmount
      };

      if (this.editingId) {
        this.svc.updateRecord(this.editingId, payload).subscribe(() => {
          this.svc.clearEditingRecord();
          localStorage.removeItem(this.draftKey);
          this.draftValue = null;
          this.submitted = false;
        });
        return;
      }

      this.svc.addRecord(payload).subscribe(() => {
        this.form.reset({
          country: this.countries[0]?.code ?? '',
          discount: 0,
          discountType: 'Amount'
        });
        this.svc.clearEditingRecord();
        localStorage.removeItem(this.draftKey);
        this.draftValue = null;
        this.submitted = false;
      });
    });
  }
}