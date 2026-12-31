import { render, screen, userEvent } from '@test-utils';
import { vi } from 'vitest';
import DateRangeSearchForm from './DateRangeSearchForm';

const RANGE_ERROR = '終止年份不能早於起始年份';

async function setYear(label: string, year: string) {
  const input = screen.getByLabelText(label);
  await userEvent.clear(input);
  if (year) {
    await userEvent.type(input, year);
  }
}

const submit = () => userEvent.click(screen.getByRole('button', { name: '搜索' }));

describe('DateRangeSearchForm', () => {
  it('submits BC years as negative numbers', async () => {
    const onSubmit = vi.fn();
    render(<DateRangeSearchForm search={null} onSubmit={onSubmit} />);
    await userEvent.click(screen.getAllByRole('button', { name: '公元' })[0]);
    await setYear('起始年份', '140');
    await setYear('終止年份', '25');
    await submit();
    expect(onSubmit).toHaveBeenCalledWith(-140, 25);
  });

  it('rejects a reversed range until it is corrected', async () => {
    const onSubmit = vi.fn();
    render(<DateRangeSearchForm search={null} onSubmit={onSubmit} />);
    await setYear('起始年份', '700');
    await setYear('終止年份', '600');
    await submit();
    expect(screen.getByText(RANGE_ERROR)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await setYear('起始年份', '500');
    expect(screen.queryByText(RANGE_ERROR)).not.toBeInTheDocument();
    await submit();
    expect(onSubmit).toHaveBeenCalledWith(500, 600);
  });

  it('rejects an empty year', async () => {
    const onSubmit = vi.fn();
    render(<DateRangeSearchForm search={null} onSubmit={onSubmit} />);
    await setYear('終止年份', '');
    await submit();
    expect(screen.getByText('請輸入年份')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
