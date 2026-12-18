import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { ToolCard } from '@/components/tools/ToolCard';
import { getAllTools } from '@/config/tools';
import { searchTools } from '@/lib/utils/search';
import { useFavorites } from '@/hooks/useFavorites';
import { recentTools } from '@/lib/utils/recent-tools';
import type { Locale } from '@/lib/i18n/config';
import type { Tool, ToolCategory } from '@/types/tool';

const popular: Record<string, [string, string, string, string]> = {
  'merge-pdf': ['合并 PDF', '将多个文件合成一份', 'Merge PDFs', 'Combine multiple documents'],
  'split-pdf': ['拆分 PDF', '按页码或范围拆分', 'Split PDF', 'Separate pages or ranges'],
  'compress-pdf': ['压缩 PDF', '减小文档体积', 'Compress PDF', 'Reduce file size'],
  'organize-pdf': ['整理页面', '拖动页面调整顺序', 'Organize pages', 'Drag pages to reorder'],
  'pdf-to-jpg': ['PDF 转 JPG', '将页面导出为图片', 'PDF to JPG', 'Save pages as images'],
  'jpg-to-pdf': ['JPG 转 PDF', '把图片装订成文档', 'JPG to PDF', 'Collect images in a PDF'],
  'add-watermark': ['添加水印', '添加文字或图片标记', 'Watermark', 'Add text or image marks'],
  'sign-pdf': ['签署 PDF', '手写或导入签名', 'Sign PDF', 'Draw or import a signature'],
  'edit-pdf': ['编辑 PDF', '修改文字、添加批注', 'Edit PDF', 'Edit text or annotate'],
  'rotate-pdf': ['旋转页面', '调整页面方向', 'Rotate pages', 'Change page orientation'],
  'page-numbers': ['添加页码', '设置编号位置和样式', 'Page numbers', 'Set numbering and style'],
  'ocr-pdf': ['文字识别', '让扫描件可以搜索', 'OCR', 'Make scans searchable'],
};
const tools = getAllTools();
const popularTools = Object.keys(popular)
  .map((id) => tools.find((tool) => tool.id === id))
  .filter((tool): tool is Tool => !!tool);
const tabs: [string, string, ToolCategory[], string?][] = [
  ['常用工具', 'Popular', [], '常用'],
  ['全部', 'All', []],
  ['整理与优化', 'Organize', ['organize-manage', 'optimize-repair'], '整理'],
  ['格式转换', 'Convert', ['convert-from-pdf', 'convert-to-pdf'], '转换'],
  ['编辑与批注', 'Edit', ['edit-annotate'], '编辑'],
  ['安全', 'Security', ['secure-pdf']],
  ['收藏', 'Favorites', []],
  ['最近', 'Recent', []],
];

interface ToolShelfProps {
  locale: Locale;
  content?: Record<string, { title: string; description: string }>;
  onLaunch?: (path: string) => void;
}

export function ToolShelf({ locale, content, onLaunch }: ToolShelfProps) {
  const zh = locale.startsWith('zh');
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState(0);
  const { favorites } = useFavorites();
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const category = params.get('category');
    const index = tabs.findIndex(([, name, groups]) =>
      name.toLowerCase() === category || groups.some(group => group === category));
    setTab(index < 0 ? 0 : index);
    setQuery(params.get('q') || '');
    setRecent(recentTools());
    if (location.hash === '#tools') document.getElementById('tools')?.scrollIntoView();
  }, []);
  const search = query.trim();
  const categories = tabs[tab][2];
  const label = zh ? '搜索全部工具' : 'Search all tools';
  const copy = (tool: Tool) => {
    const names = popular[tool.id];
    if (!names || (!zh && locale !== 'en')) return content?.[tool.id];
    return { title: names[zh ? 0 : 2], description: names[zh ? 1 : 3] };
  };
  const view = tabs[tab][1];
  const results = search
    ? searchTools(search, content).map(({ tool }) => tool)
    : view === 'Favorites' ? tools.filter(tool => favorites.includes(tool.id))
    : view === 'Recent' ? recent.flatMap(id => tools.filter(tool => tool.id === id))
    : view === 'Popular' ? popularTools
    : view === 'All' ? tools
    : tools.filter((tool) => !categories.length || categories.includes(tool.category));
  return (
    <section className="pdf-tools scroll-mt-20" id="tools">
      <div className="pdf-filter">
        <div className="pdf-tabs">
          {tabs.map(([cn, en, , short], i) => en === 'Recent' && !recent.length ? null : (
            <button
              key={en}
              aria-pressed={!search && i === tab}
              onClick={() => {
                setQuery('');
                setTab(i);
                const url = new URL(window.location.href);
                url.searchParams.delete('q');
                url.searchParams.set('category', en.toLowerCase());
                url.hash = 'tools';
                window.history.replaceState(null, '', url);
              }}
            >
              {zh ? (
                <>
                  <span className="sm:hidden">{short || cn}</span>
                  <span className="hidden sm:inline">{cn}</span>
                </>
              ) : (
                en
              )}
            </button>
          ))}
        </div>
        <label className="pdf-search">
          <Search size={17} />
          <input
            type="search"
            id="workbench-tool-search"
            placeholder={label}
            aria-label={label}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing && search && results.length) {
                document.querySelector<HTMLAnchorElement>('.pdf-results a')?.click();
              }
            }}
            autoComplete="off"
          />
          {!query && <kbd>⌘ K</kbd>}
        </label>
      </div>
      <div className="pdf-results">
        {results.map((tool) => (
          <ToolCard
            key={tool.id}
            tool={tool}
            locale={locale}
            localizedContent={copy(tool)}
            showFavorite={false}
            onLaunch={popular[tool.id] && tool.acceptedFormats.includes('.pdf') ? onLaunch : undefined}
          />
        ))}
      </div>
      {search && results.length > 0 && <p className="pdf-results-count" aria-live="polite">{results.length} {zh ? '个匹配工具' : 'matching tools'}</p>}
      {!results.length && (
        <p className="py-10 text-center" role="status">
          {!search && view === 'Favorites'
            ? (zh ? '在工具标题旁点亮星标，即可加入收藏。' : 'Select the star beside a tool title to save it here.')
            : (zh ? '没有匹配的工具，试试其他关键词。' : 'No matches. Try another keyword.')}
        </p>
      )}
    </section>
  );
}
