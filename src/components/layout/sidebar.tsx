'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Landmark,
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  Calculator,
  Sparkles,
  Settings,
  Users,
} from 'lucide-react';

import { cn } from '@/lib/utils';
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
} from '@/components/ui/sidebar';

const menuItems = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
  },
  {
    href: '/expenses',
    label: 'Expenses',
    icon: Wallet,
  },
  {
    href: '/iou',
    label: 'IOUs',
    icon: ArrowLeftRight,
  },
  {
    href: '/contacts',
    label: 'Contacts',
    icon: Users,
  },
  {
    href: '/bill-splitter',
    label: 'Bill Splitter',
    icon: Calculator,
  },
  {
    href: '/recommendations',
    label: 'Recommendations',
    icon: Sparkles,
  },
];

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Landmark className="h-6 w-6" />
          </div>
          <div className="flex flex-col">
            <h2 className="font-headline text-lg font-bold">Fortress</h2>
            <p className="-mt-1 text-sm text-muted-foreground">Finance</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent className="p-2">
        <SidebarMenu>
          {menuItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <Link href={item.href} passHref>
                <SidebarMenuButton
                  isActive={pathname.startsWith(item.href)}
                  className="w-full"
                  tooltip={item.label}
                >
                  <item.icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </Link>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <Link href="/settings" passHref>
                <SidebarMenuButton
                    isActive={pathname.startsWith('/settings')}
                    className="w-full"
                    tooltip="Settings"
                >
                    <Settings className="h-5 w-5" />
                    <span>Settings</span>
                </SidebarMenuButton>
            </Link>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
