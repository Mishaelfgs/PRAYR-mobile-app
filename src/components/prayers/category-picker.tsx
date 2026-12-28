import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ChoiceChips } from '@/components/common/choice-chips';
import { TextField } from '@/components/common/text-field';
import { spacing } from '@/constants/spacing';

const NEW = 'new-category';

interface CategoryPickerProps {
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

/** The known categories, plus a field for making up another. */
export function CategoryPicker({ options, value, onChange, error }: CategoryPickerProps) {
  const [adding, setAdding] = useState(false);
  const chips = [...options.map((name) => ({ value: name, label: name })), { value: NEW, label: '+ New category' }];
  return (
    <View style={styles.picker}>
      <ChoiceChips
        label="Category"
        options={chips}
        value={adding ? NEW : value}
        onChange={(next) => {
          setAdding(next === NEW);
          onChange(next === NEW ? '' : next);
        }}
      />
      {adding ? <TextField label="New category" value={value} onChangeText={onChange} error={error} maxLength={40} autoFocus /> : null}
    </View>
  );
}

const styles = StyleSheet.create({ picker: { gap: spacing.lg } });
