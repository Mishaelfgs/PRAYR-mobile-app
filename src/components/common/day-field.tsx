import { useState } from 'react';
import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form';

import { ChoiceChips } from '@/components/common/choice-chips';
import { FormField } from '@/components/common/form-field';
import { daysAgo, toDay } from '@/utils/dates';

type When = 'today' | 'yesterday' | 'other';

const options: { value: When; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'other', label: 'Another day' },
];

interface DayFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: string;
}

/** Chooses a "YYYY-MM-DD" day that is not in the future. */
export function DayField<T extends FieldValues>({ control, name, label }: DayFieldProps<T>) {
  const { field } = useController({ control, name });
  const [when, setWhen] = useState<When>(() => {
    if (field.value === toDay(new Date())) return 'today';
    return field.value === toDay(daysAgo(1)) ? 'yesterday' : 'other';
  });
  return (
    <>
      <ChoiceChips
        label={label}
        options={options}
        value={when}
        onChange={(next) => {
          setWhen(next);
          if (next !== 'other') field.onChange(toDay(daysAgo(next === 'today' ? 0 : 1)));
        }}
      />
      {when === 'other' ? (
        <FormField
          control={control}
          name={name}
          label="Date (year-month-day)"
          placeholder="2026-01-31"
          keyboardType="numbers-and-punctuation"
        />
      ) : null}
    </>
  );
}
