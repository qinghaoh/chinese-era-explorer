import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { act, render, screen, userEvent, waitFor, within } from '@test-utils';
import { HomePage } from './Home.page';

const NO_RESULTS = '沒有找到符合條件的年號';
const WAIT = { timeout: 10000 };

const submit = () => userEvent.click(screen.getByRole('button', { name: '搜索' }));
const openTab = (name: string) => userEvent.click(screen.getByRole('tab', { name }));
const findEra = (name: string) => screen.findByRole('heading', { name, level: 3 }, WAIT);

async function renderPage(url = '/') {
  const router = createMemoryRouter([{ path: '/', element: <HomePage /> }], {
    initialEntries: [url],
  });
  render(<RouterProvider router={router} />);
  await screen.findByRole('tab', { name: '按年號搜索' }, WAIT);
  return router;
}

async function searchName(name: string) {
  await openTab('按年號搜索');
  const input = screen.getByLabelText('年號');
  await userEvent.clear(input);
  if (name) {
    await userEvent.type(input, name);
  }
  await submit();
}

describe('HomePage', () => {
  it('finds an era by name', async () => {
    await renderPage();
    expect(screen.queryByText(NO_RESULTS)).not.toBeInTheDocument();
    await searchName('咸豐');
    expect(await findEra('咸豐')).toBeInTheDocument();
    expect(screen.queryByText(NO_RESULTS)).not.toBeInTheDocument();
  }, 20000);

  it('converts a year of an era', async () => {
    await renderPage();
    await searchName('康熙十二年');
    expect(await screen.findByText('康熙十二年，即公元一六七三年', {}, WAIT)).toBeInTheDocument();
  }, 20000);

  it('shows the year of each era when a single year is searched', async () => {
    await renderPage('/?from=1673&to=1673');
    expect(await screen.findByText('康熙十二年，即公元一六七三年', {}, WAIT)).toBeInTheDocument();
    expect(await screen.findByText('永曆二十七年，即公元一六七三年', {}, WAIT)).toBeInTheDocument();
  }, 20000);

  it('tells the user when nothing is found', async () => {
    await renderPage();
    await searchName('不存在');
    expect(await screen.findByText(NO_RESULTS)).toBeInTheDocument();
  }, 20000);

  it('rejects invalid names', async () => {
    await renderPage();
    await searchName('abc');
    expect(screen.getByText('只支持中文字符')).toBeInTheDocument();
    await searchName('');
    expect(screen.getByText('請輸入年號')).toBeInTheDocument();
  }, 20000);

  it('finds the eras of every reign of an emperor', async () => {
    const router = await renderPage();
    await openTab('按朝代/君主搜索');
    await userEvent.click(screen.getByRole('textbox', { name: '朝代' }));
    await userEvent.click(await screen.findByRole('option', { name: '明' }, WAIT));
    await userEvent.click(screen.getByRole('textbox', { name: '君主' }));
    await userEvent.click(await screen.findByRole('option', { name: '明英宗 朱祁鎮' }, WAIT));
    await submit();
    expect(await findEra('正統')).toBeInTheDocument();
    expect(await findEra('天順')).toBeInTheDocument();
    expect(Object.fromEntries(new URLSearchParams(router.state.location.search))).toEqual({
      dynasty: '明',
      emperor: '明-朱祁鎮',
    });
  }, 20000);

  it('returns to the first page on a new search', async () => {
    await renderPage();
    // Without a dynasty, all eras are listed
    await openTab('按朝代/君主搜索');
    await submit();
    await userEvent.click(await screen.findByRole('button', { name: '3' }, WAIT));
    expect(screen.getByRole('button', { name: '3' })).toHaveAttribute('aria-current', 'page');

    await searchName('建');
    expect(await screen.findByRole('heading', { name: /^搜索結果/ }, WAIT)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '1' })).toHaveAttribute('aria-current', 'page');

    // A single page has no buttons
    await searchName('咸豐');
    expect(await findEra('咸豐')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: '分頁' })).not.toBeInTheDocument();
  }, 20000);

  it('opens a well-known era from the list below the search', async () => {
    await renderPage();
    const nav = await screen.findByRole('navigation', { name: '著名年號' }, WAIT);
    const scroll = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
    await userEvent.click(within(nav).getByRole('link', { name: /^康熙/ }));
    expect(await findEra('康熙')).toBeInTheDocument();
    // The results are above the links
    expect(scroll).toHaveBeenCalledOnce();
    scroll.mockRestore();
    expect(screen.getByLabelText('年號')).toHaveValue('康熙');
    expect(screen.getByRole('heading', { name: /^康熙\s*共.*條$/, level: 2 })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: '著名年號' })).toBeInTheDocument();
  }, 20000);

  describe('links', () => {
    it('opens a search by name', async () => {
      const scroll = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
      await renderPage('/?name=咸豐');
      expect(await findEra('咸豐')).toBeInTheDocument();
      expect(screen.getByLabelText('年號')).toHaveValue('咸豐');
      expect(scroll).not.toHaveBeenCalled();
      scroll.mockRestore();
    }, 20000);

    it('opens a search by years', async () => {
      await renderPage('/?from=-2&to=1');
      expect(await findEra('元始')).toBeInTheDocument();
      expect(screen.getByLabelText('起始年份')).toHaveValue('2');
      expect(screen.getByRole('button', { name: '公元前' })).toBeInTheDocument();
      expect(screen.getByLabelText('終止年份')).toHaveValue('1');
    }, 20000);

    it('opens a search by emperor', async () => {
      await renderPage('/?dynasty=明&emperor=明-朱棣');
      expect(await findEra('永樂')).toBeInTheDocument();
      await waitFor(
        () => expect(screen.getByRole('textbox', { name: '朝代' })).toHaveValue('明'),
        WAIT
      );
      expect(screen.getByRole('textbox', { name: '君主' })).toHaveValue('明成祖 朱棣');
    }, 20000);

    it('ignores an invalid search', async () => {
      await renderPage('/?from=9&to=5');
      expect(screen.queryByText(NO_RESULTS)).not.toBeInTheDocument();
    }, 20000);

    it('returns to the previous search with the back button', async () => {
      const router = await renderPage();
      await searchName('咸豐');
      await findEra('咸豐');
      // Repeating the search does not add a step
      await submit();
      await searchName('康熙');
      await findEra('康熙');

      await act(() => router.navigate(-1));
      expect(await findEra('咸豐')).toBeInTheDocument();
      expect(screen.getByLabelText('年號')).toHaveValue('咸豐');

      await act(() => router.navigate(-1));
      await waitFor(() => expect(router.state.location.search).toBe(''));
      expect(screen.queryByRole('heading', { name: '咸豐' })).not.toBeInTheDocument();
    }, 20000);
  });

  describe('timeline', () => {
    const findBlock = (name: string | RegExp) => screen.findByRole('button', { name }, WAIT);
    const getParams = (router: Awaited<ReturnType<typeof renderPage>>) =>
      Object.fromEntries(new URLSearchParams(router.state.location.search));

    it('opens in its own tab and shows the eras in use', async () => {
      const router = await renderPage('/?name=咸豐');
      await findEra('咸豐');
      await openTab('時間軸');
      expect(await findBlock(/^東晉 隆安，/)).toBeInTheDocument();
      expect(screen.getByText('公元400年：11 個年號')).toBeInTheDocument();
      expect(
        await screen.findByText('隆安四年，即公元四〇〇年', { selector: 'p' }, WAIT)
      ).toBeVisible();
      // The results of the search are not displayed below the timeline
      expect(screen.queryByRole('heading', { name: '咸豐' })).not.toBeInTheDocument();
      await waitFor(() => expect(getParams(router)).toEqual({ timeline: '300..440', year: '400' }));

      await act(() => router.navigate(-1));
      expect(await findEra('咸豐')).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: '按年號搜索' })).toHaveAttribute(
        'aria-selected',
        'true'
      );
    }, 20000);

    it('selects an era on the chart and in the list', async () => {
      await renderPage('/?timeline=300..440&year=400');
      await userEvent.click(await findBlock(/^前秦 建元，/));
      expect(await findEra('建元')).toBeInTheDocument();
      expect(screen.getByText('建元元年，即公元三六五年', { selector: 'p' })).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: /^興寧三年/ }));
      expect(await findEra('興寧')).toBeInTheDocument();
    }, 20000);

    it('jumps to periods and years', async () => {
      const router = await renderPage('/?timeline=300..440&year=400');
      await userEvent.click(await findBlock('三國'));
      expect(await findBlock(/^蜀漢 建興，/)).toBeInTheDocument();
      await waitFor(() => expect(getParams(router)).toEqual({ timeline: '220..280', year: '230' }));

      const input = screen.getByLabelText('年份');
      await userEvent.type(input, '2000');
      await userEvent.click(screen.getByRole('button', { name: '跳至年份' }));
      expect(screen.getByText('請輸入前140至1945之間的年份')).toBeInTheDocument();
      await userEvent.clear(input);
      await userEvent.type(input, '前139');
      await userEvent.click(screen.getByRole('button', { name: '跳至年份' }));
      expect(await findEra('建元')).toBeInTheDocument();
      expect(screen.getByText('公元前139年：1 個年號')).toBeInTheDocument();
    }, 20000);

    it('shows the short-lived regimes on request', async () => {
      await renderPage('/?timeline=600..640&year=618');
      await findBlock(/^唐 武德，/);
      expect(screen.queryByRole('group', { name: '起事與割據政權' })).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('checkbox', { name: /顯示起事與割據政權/ }));
      expect(await findBlock(/^永平 魏（李密），/)).toBeInTheDocument();
    }, 20000);

    it('returns to the same years after a search form', async () => {
      const router = await renderPage('/?timeline=600..640&year=618');
      await findBlock(/^唐 武德，/);
      await userEvent.click(screen.getByRole('button', { name: '較晚' }));
      await waitFor(() => expect(getParams(router).timeline).toBe('616..656'));
      await openTab('按朝代/君主搜索');
      expect(router.state.location.search).toBe('');
      expect(screen.getByRole('textbox', { name: '朝代' })).toBeVisible();
      await openTab('時間軸');
      expect(await findBlock(/^唐 貞觀，/)).toBeInTheDocument();
      expect(getParams(router)).toEqual({ timeline: '616..656', year: '618' });
    }, 20000);
  });
});
