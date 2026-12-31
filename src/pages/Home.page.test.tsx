import { render, screen, userEvent } from '@test-utils';
import { HomePage } from './Home.page';

const NO_RESULTS = '沒有找到符合條件的年號';
const WAIT = { timeout: 10000 };

const submit = () => userEvent.click(screen.getByRole('button', { name: '搜索' }));

async function searchName(name: string) {
  await userEvent.click(screen.getByRole('tab', { name: '按年號搜索' }));
  const input = screen.getByLabelText('年號');
  await userEvent.clear(input);
  if (name) {
    await userEvent.type(input, name);
  }
  await submit();
}

describe('HomePage', () => {
  beforeEach(async () => {
    render(<HomePage />);
    await screen.findByRole('tab', { name: '按年號搜索' }, WAIT);
  }, 20000);

  it('finds an era by name', async () => {
    expect(screen.queryByText(NO_RESULTS)).not.toBeInTheDocument();
    await searchName('咸豐');
    expect(await screen.findByRole('heading', { name: '咸豐' }, WAIT)).toBeInTheDocument();
    expect(screen.queryByText(NO_RESULTS)).not.toBeInTheDocument();
  }, 20000);

  it('tells the user when nothing is found', async () => {
    await searchName('不存在');
    expect(screen.getByText(NO_RESULTS)).toBeInTheDocument();
  }, 20000);

  it('rejects invalid names', async () => {
    await searchName('abc');
    expect(screen.getByText('只支持中文字符')).toBeInTheDocument();
    await searchName('');
    expect(screen.getByText('請輸入年號')).toBeInTheDocument();
  }, 20000);

  it('finds the eras of every reign of an emperor', async () => {
    await userEvent.click(screen.getByRole('tab', { name: '按朝代/君主搜索' }));
    await userEvent.click(screen.getByRole('textbox', { name: '朝代' }));
    await userEvent.click(await screen.findByRole('option', { name: '明' }, WAIT));
    await userEvent.click(screen.getByRole('textbox', { name: '君主' }));
    await userEvent.click(await screen.findByRole('option', { name: '明英宗 朱祁鎮' }, WAIT));
    await submit();
    expect(await screen.findByRole('heading', { name: '正統' }, WAIT)).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: '天順' }, WAIT)).toBeInTheDocument();
  }, 20000);

  it('returns to the first page on a new search', async () => {
    // Without a dynasty, all eras are listed
    await userEvent.click(screen.getByRole('tab', { name: '按朝代/君主搜索' }));
    await submit();
    await userEvent.click(await screen.findByRole('button', { name: '3' }, WAIT));
    expect(screen.getByRole('button', { name: '3' })).toHaveAttribute('aria-current', 'page');

    await searchName('咸豐');
    expect(await screen.findByRole('heading', { name: '咸豐' }, WAIT)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '1' })).toHaveAttribute('aria-current', 'page');
  }, 20000);
});
