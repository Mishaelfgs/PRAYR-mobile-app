import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';

import { TextField, type TextFieldProps } from '@/components/common/text-field';

interface FormFieldProps<T extends FieldValues> extends Omit<TextFieldProps, 'value' | 'error'> {
  control: Control<T>;
  name: FieldPath<T>;
}

export function FormField<T extends FieldValues>({ control, name, ...rest }: FormFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextField
          {...rest}
          value={field.value}
          onChangeText={field.onChange}
          onBlur={field.onBlur}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}
