import React, { useEffect, useState } from 'react';
import { Tabs } from '@mantine/core';
import ChineseEraSearchForm from './ChineseEraSearchForm';
import EmperorSearchForm from './EmperorSearchForm';
import DateRangeSearchForm from './DateRangeSearchForm';
import classes from './SearchTabs.module.css';
import { Search } from '@/types';

interface SearchTabsProps {
  /** The current search, which is displayed in the forms */
  search: Search | null;
  onSearch: (search: Search) => void;
}

const SearchTabs: React.FC<SearchTabsProps> = ({ search, onSearch }) => {
  const [activeTab, setActiveTab] = useState<string | null>(search?.type ?? 'name');

  useEffect(() => {
    if (search) {
      setActiveTab(search.type);
    }
  }, [search]);

  return (
    <Tabs
      variant="unstyled"
      value={activeTab}
      onChange={setActiveTab}
      orientation="horizontal"
      classNames={classes}
    >
      <Tabs.List justify="center">
        <Tabs.Tab value="name" py="md">
          按年號搜索
        </Tabs.Tab>
        <Tabs.Tab value="years" py="md">
          按年份範圍搜索
        </Tabs.Tab>
        <Tabs.Tab value="emperor" py="md">
          按朝代/君主搜索
        </Tabs.Tab>
      </Tabs.List>

      <Tabs.Panel value="name" py="md">
        <ChineseEraSearchForm
          search={search}
          onSubmit={(name) => onSearch({ type: 'name', name })}
        />
      </Tabs.Panel>
      <Tabs.Panel value="years" py="md">
        <DateRangeSearchForm
          search={search}
          onSubmit={(startYear, endYear) => onSearch({ type: 'years', startYear, endYear })}
        />
      </Tabs.Panel>
      <Tabs.Panel value="emperor" py="md">
        <EmperorSearchForm
          search={search}
          onSubmit={(dynasty, emperor) => onSearch({ type: 'emperor', dynasty, emperor })}
        />
      </Tabs.Panel>
    </Tabs>
  );
};

export default SearchTabs;
