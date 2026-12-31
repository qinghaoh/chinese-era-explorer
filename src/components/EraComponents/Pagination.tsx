import React from 'react';
import { Pagination as MantinePagination, Select, Group } from '@mantine/core';

export const PAGE_SIZES = [10, 20, 50];

interface PaginationProps {
  itemsPerPage: number;
  totalItems: number;
  paginate: (pageNumber: number) => void;
  currentPage: number;
  setItemsPerPage: (value: number) => void;
}

const Pagination: React.FC<PaginationProps> = ({
  itemsPerPage,
  totalItems,
  paginate,
  currentPage,
  setItemsPerPage,
}) => {
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  return (
    <nav aria-label="分頁">
      <Group align="center" style={{ justifyContent: 'space-between' }}>
        <MantinePagination value={currentPage} onChange={paginate} total={totalPages} withEdges />

        <Select
          aria-label="每頁條數"
          allowDeselect={false}
          value={itemsPerPage.toString()}
          onChange={(value) => setItemsPerPage(Number(value))}
          data={PAGE_SIZES.map((size) => ({ value: `${size}`, label: `每頁${size}條` }))}
          w={130}
        />
      </Group>
    </nav>
  );
};

export default React.memo(Pagination);
