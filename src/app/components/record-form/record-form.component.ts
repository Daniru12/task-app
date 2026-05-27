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
    amount: new FormControl(null, [Validators.required, Validators.min(0), Validators.max(1000000)])
  });

  constructor(private svc: RecordService) {}

  ngOnInit(): void {
    this.form.get('country')?.valueChanges.subscribe(() => {
      this.form.get('phone')?.updateValueAndValidity({ onlySelf: true });
    });
  }

  get f() { return this.form.controls; }

  get selectedCountry(): CountryOption | undefined {
    const code = this.f.country.value;
    return this.countries.find(country => country.code === code);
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
        record.countryDialCode === country.dialCode && String(record.phone).trim() === digits
      );

      return exists ? { duplicatePhone: true } : null;
    };
  }

  submit(): void {
    this.submitted = true;
    this.errorMsg = '';
    if (this.form.invalid) return;

    const email = this.f.email.value;

    this.svc.isEmailTaken(email).subscribe(taken => {
      if (taken) {
        this.errorMsg = 'Email address already exists.';
        return;
      }

      const country = this.selectedCountry;
      const payload = {
        name: this.f.name.value,
        email: this.f.email.value,
        countryCode: country?.code ?? '',
        countryDialCode: country?.dialCode ?? '',
        phone: this.f.phone.value,
        amount: Number(this.f.amount.value)
      };

      this.svc.addRecord(payload).subscribe(() => {
        this.form.reset({ country: this.countries[0]?.code ?? '' });
        this.submitted = false;
      });
    });
  }
}