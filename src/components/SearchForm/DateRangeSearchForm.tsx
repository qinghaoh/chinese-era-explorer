import { useEffect } from 'react';
import { useForm } from '@mantine/form';
import { Box, Group, Stack } from '@mantine/core';
import YearInput from '../EraComponents/YearInput';
import SearchButton from './SearchButton';
import { Search } from '@/types';

interface DateRangeSearchFormProps {
  search: Search | null;
  onSubmit: (startYear: number, endYear: number) => void;
}

// BC years are negative
const computeYear = (year: number, era: string) =>
  era === '公元' ? Math.abs(year) : -Math.abs(year);

// The value is an empty string when the input is cleared
const validateYear = (year: number | string) =>
  typeof year === 'number' && year !== 0 ? null : '請輸入年份';

const DateRangeSearchForm: React.FC<DateRangeSearchFormProps> = ({ search, onSubmit }) => {
  const form = useForm({
    initialValues: {
      startYear: 1,
      startEra: '公元',
      endYear: 1,
      endEra: '公元',
    },

    validate: {
      startYear: validateYear,
      endYear: (value, values) => {
        const yearError = validateYear(value);
        if (yearError || validateYear(values.startYear)) {
          return yearError;
        }
        return computeYear(values.startYear, values.startEra) > computeYear(value, values.endEra)
          ? '終止年份不能早於起始年份'
          : null;
      },
    },
  });

  useEffect(() => {
    if (search?.type === 'years') {
      form.setValues({
        startYear: Math.abs(search.startYear),
        startEra: search.startYear < 0 ? '公元前' : '公元',
        endYear: Math.abs(search.endYear),
        endEra: search.endYear < 0 ? '公元前' : '公元',
      });
    }
  }, [search]);

  const handleSubmit = (values: typeof form.values) => {
    onSubmit(
      computeYear(values.startYear, values.startEra),
      computeYear(values.endYear, values.endEra)
    );
  };

  return (
    <Box maw={400} mx="auto">
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <Stack justify="center" gap="md">
          <YearInput form={form} yearField="startYear" eraField="startEra" label="起始年份" />
          <YearInput form={form} yearField="endYear" eraField="endEra" label="終止年份" />
        </Stack>
        <Group justify="flex-end" my="md">
          <SearchButton type="submit" />
        </Group>
      </form>
    </Box>
  );
};

export default DateRangeSearchForm;
