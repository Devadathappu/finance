'use client';

import { Header } from '@/components/layout/header';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ious } from '@/lib/data';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { PlaceHolderImages } from '@/lib/placeholder-images';

const IouCard = ({ iou }: { iou: (typeof ious)[0] }) => {
  const placeholderImage = PlaceHolderImages.find(p => p.id === iou.avatar);
  
  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-4">
        <Avatar>
          <AvatarImage data-ai-hint={placeholderImage?.imageHint || 'person portrait'} src={placeholderImage?.imageUrl || `https://picsum.photos/seed/${iou.avatar}/40/40`} />
          <AvatarFallback>{iou.person.charAt(0)}</AvatarFallback>
        </Avatar>
        <div>
          <CardTitle>{iou.person}</CardTitle>
          <CardDescription>Due by {iou.dueDate}</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold">
          ${iou.amount.toFixed(2)}
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Badge variant={iou.status === 'paid' ? 'secondary' : 'default'} className={cn(iou.status === 'pending' && 'bg-accent text-accent-foreground')}>
          {iou.status}
        </Badge>
        {iou.status === 'pending' && <Button size="sm">Mark as Paid</Button>}
      </CardFooter>
    </Card>
  );
}

export default function IouPage() {
  const lent = ious.filter((iou) => iou.type === 'lent');
  const borrowed = ious.filter((iou) => iou.type === 'borrowed');

  return (
    <>
      <Header
        title="IOUs"
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'IOUs' }]}
      />
      <main className="flex-1 p-4 sm:px-6 sm:py-0">
        <Tabs defaultValue="lent">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="lent">Money Lent</TabsTrigger>
            <TabsTrigger value="borrowed">Money Borrowed</TabsTrigger>
          </TabsList>
          <TabsContent value="lent">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-4">
              {lent.map((iou) => (
                <IouCard key={iou.id} iou={iou} />
              ))}
            </div>
             {lent.length === 0 && <p className="text-muted-foreground text-center mt-8">You haven't lent money to anyone.</p>}
          </TabsContent>
          <TabsContent value="borrowed">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-4">
              {borrowed.map((iou) => (
                <IouCard key={iou.id} iou={iou} />
              ))}
            </div>
            {borrowed.length === 0 && <p className="text-muted-foreground text-center mt-8">You don't owe money to anyone.</p>}
          </TabsContent>
        </Tabs>
      </main>
    </>
  );
}
