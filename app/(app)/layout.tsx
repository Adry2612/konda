import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import Image from 'next/image';
import Link from 'next/link';
import { SignOut } from '@phosphor-icons/react/dist/ssr';
import { LocaleSwitcher } from '@/components/app-shell/locale-switcher';
import { MainNav } from '@/components/app-shell/main-nav';
import { Button } from '@/components/ui/button';
import { requireUser } from '@/lib/auth';
import { signOut } from './actions';

export default async function AppLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  await requireUser();
  const t = await getTranslations();

  return (
    <div className='flex min-h-dvh flex-col'>
      <a
        className='sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-canvas'
        href='#contenido'
      >
        {t('common.skipToContent')}
      </a>

      <header className='sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur-sm'>
        <div className='mx-auto flex h-16 w-full max-w-5xl items-center gap-1 px-2 sm:gap-3 sm:px-6'>
          <Link
            className='flex shrink-0 items-center gap-2'
            href='/'
          >
            <Image
              alt=''
              aria-hidden='true'
              className='size-8 rounded-[4px]'
              height={32}
              priority
              src='/konda-red.png'
              width={32}
            />
            <span className='sr-only sm:not-sr-only sm:inline-block sm:font-display sm:text-[1.375rem] sm:leading-none sm:tracking-[-0.02em] sm:relative sm:top-[3px] lg:text-[1.875rem] lg:top-1'>
              {t('common.appName')}
            </span>
          </Link>

          <nav
            aria-label={t('nav.label')}
            className='flex flex-1 items-center gap-0.5 sm:justify-center sm:gap-1'
          >
            <MainNav />
          </nav>

          <div className='flex shrink-0 items-center gap-2'>
            <LocaleSwitcher />
            <form action={signOut}>
              <Button
                aria-label={t('common.signOut')}
                size='sm'
                title={t('common.signOut')}
                type='submit'
                variant='ghost'
              >
                <SignOut
                  aria-hidden='true'
                  size={16}
                  weight='bold'
                />
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main
        className='flex-1'
        id='contenido'
      >
        {children}
      </main>
    </div>
  );
}
