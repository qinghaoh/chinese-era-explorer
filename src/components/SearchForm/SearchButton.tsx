import { Button } from '@mantine/core';
import { IconSearch } from '@tabler/icons-react';

interface SearchButtonProps {
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  size?: 'md' | 'lg';
}

function SearchButton({ type = 'button', disabled, size = 'md' }: SearchButtonProps) {
  return (
    <Button type={type} disabled={disabled} leftSection={<IconSearch size={18} />} size={size}>
      搜索
    </Button>
  );
}

export default SearchButton;
