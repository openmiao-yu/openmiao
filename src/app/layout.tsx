import type { Metadata } from 'next';
import { Inspector } from 'react-dev-inspector';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: '喵仟仟-专业培训助手',
    template: '%s | 喵仟仟',
  },
  description:
    '喵仟仟是基于知识库的智能培训问答平台，为您提供专业的培训课程咨询和解答服务',
  keywords: [
    '培训助手',
    '智能问答',
    '知识库',
    'AI助手',
    '培训课程',
  ],
  authors: [{ name: '喵仟仟', url: '/' }],
  generator: '喵仟仟',
  icons: {
    icon: '/miaofavicon.png',
  },
  openGraph: {
    title: '喵仟仟-专业培训助手',
    description: '基于知识库的智能培训问答平台',
    url: '/',
    siteName: '喵仟仟',
    locale: 'zh_CN',
    type: 'website',
  },
  // twitter: {
  //   card: 'summary_large_image',
  //   title: 'Coze Code | Your AI Engineer is Here',
  //   description:
  //     'Build and deploy full-stack applications through AI conversation. No env setup, just flow.',
  //   // images: [''],
  // },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isDev = process.env.COZE_PROJECT_ENV === 'DEV';

  return (
    <html lang="en">
      <body className={`antialiased`}>
        {isDev && <Inspector />}
        {children}
      </body>
    </html>
  );
}
