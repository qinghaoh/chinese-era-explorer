import { Group, TextInput, Box } from '@mantine/core';
import { useForm } from '@mantine/form';
import React, { useEffect } from 'react';
import SearchButton from './SearchButton';
import { Search } from '@/types';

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

  return (
    <Box maw={460} mx="auto" my="md">
      <form onSubmit={form.onSubmit(handleSubmit)}>
        {/* The label and the error are above the input, so that the button stays next to it */}
        <Group align="flex-end" gap="sm" wrap="nowrap">
          <TextInput
            flex={1}
            size="lg"
            label="年號"
            placeholder="例如：永樂三年"
            inputWrapperOrder={['label', 'error', 'input']}
            {...form.getInputProps('chinesesEraName')}
          />
          <SearchButton type="submit" size="lg" />
        </Group>
      </form>
    </Box>
  );
};

export default ChineseEraSearchForm;
