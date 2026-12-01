import { Injectable } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ValidationErrors,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { parseAmount } from '../coris-data/format';
import { JourneyField } from '../../shared/models/payment.models';

@Injectable({ providedIn: 'root' })
export class DynamicFormService {
  constructor(private readonly fb: FormBuilder) {}

  build(fields: JourneyField[]): FormGroup {
    const controls: Record<string, unknown> = {};
    for (const field of fields) {
      const initial = field.type === 'CHECKBOX' ? false : null;
      controls[field.code] = [initial, this.validatorsFor(field)];
    }
    return this.fb.group(controls);
  }

  validatorsFor(field: JourneyField) {
    const list = [];
    if (field.required) {
      if (field.type === 'CHECKBOX') {
        list.push(Validators.requiredTrue);
      } else {
        list.push(Validators.required);
      }
    }
    switch (field.type) {
      case 'EMAIL':
        list.push(Validators.email);
        break;
      case 'PHONE':
        list.push(Validators.pattern(/^\+?[0-9]{8,15}$/));
        break;
      case 'MONEY':
        list.push(this.amountMinMax(field.min ?? 0.01, field.max));
        break;
      case 'NUMBER':
        list.push(Validators.min(field.min ?? 0.01));
        if (field.max != null) {
          list.push(Validators.max(field.max));
        }
        break;
      default:
        break;
    }
    if (field.pattern) {
      list.push(Validators.pattern(field.pattern));
    }
    return list;
  }

  /** Réapplique les validateurs d'un champ (après un showWhen). */
  applyValidators(control: AbstractControl, field: JourneyField): void {
    control.setValidators(this.validatorsFor(field));
    control.updateValueAndValidity({ emitEvent: false });
  }

  /** Valide un montant affiché avec séparateurs (« 10 000 ») ou numérique. */
  private amountMinMax(min: number, max?: number): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      if (control.value == null || control.value === '') {
        return null;
      }
      const n = parseAmount(control.value);
      if (!Number.isFinite(n)) {
        return { amount: true };
      }
      if (n < min) {
        return { min: { min, actual: n } };
      }
      if (max != null && n > max) {
        return { max: { max, actual: n } };
      }
      return null;
    };
  }

  moneyPositive(control: AbstractControl): ValidationErrors | null {
    const v = parseAmount(control.value);
    return !Number.isFinite(v) || v <= 0 ? { moneyPositive: true } : null;
  }
}
