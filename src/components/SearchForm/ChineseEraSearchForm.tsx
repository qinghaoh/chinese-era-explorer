import { TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import React, { useEffect } from 'react';
import SearchButton from './SearchButton';
import classes from './SearchForm.module.css';
import { Search } from '@/types';

const INPUT_ID = 'era-name';

interface ChineseEraSearchFormProps {
  search: Search | null;
  onSubmit: (chineseEraName: string) => void; // Simplified onSubmit to only pass the value
}

const ChineseEraSearchForm: React.FC<ChineseEraSearchFormProps> = ({ search, onSubmit }) => {
  const form = useForm({
    initialValues: {
      chinesesEraName: '',
    },

    validate: {
      chinesesEraName: (value) => {
        if (!value.trim()) {
          return '請輸入年號';
        }
        return /[\u4e00-\u9fff\u3400-\u4DBF]/.test(value) ? null : '只支持中文字符';
      },
    },
  });

  useEffect(() => {
    if (search?.type === 'name') {
      form.setValues({ chinesesEraName: search.name });
    }
  }, [search]);

  const handleSubmit = (values: typeof form.values) => {
    onSubmit(values.chinesesEraName);
  };

  const { error, ...inputProps } = form.getInputProps('chinesesEraName');

  return (
    <form onSubmit={form.onSubmit(handleSubmit)}>
      <div className={classes.bar}>
        <label htmlFor={INPUT_ID} className={classes.nameLabel}>
          年號
        </label>
        <TextInput
          id={INPUT_ID}
          className={classes.name}
          variant="unstyled"
          placeholder="例如：永樂三年"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${INPUT_ID}-error` : undefined}
          {...inputProps}
        />
        <SearchButton type="submit" />
      </div>
      {error && (
        <p id={`${INPUT_ID}-error`} className={classes.error} role="alert">
          {error}
        </p>
      )}
    </form>
  );
};

export default ChineseEraSearchForm;
