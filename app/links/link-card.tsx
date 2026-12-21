"use client";

import type { FriendLink } from "@nocp/shared";
import {
  Card,
  CardDescription,
  CardTitle
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function LinkCard({
  name,
  description,
  url,
  avatar
}: FriendLink) {
  const handleClick = () => {
    window.open(url, "_blank");
  };

  return (
    <Card
      className="h-28 p-0 rounded-md flex flex-row gap-0 overflow-hidden cursor-pointer group"
      title={url}
      onClick={() => handleClick()}>
      <img src={avatar} alt={name} width={112} height={112} className="object-cover"/>
      <div className="p-5 flex flex-col justify-between">
        <CardTitle>
          <Button className="p-0 text-xl font-semibold group-hover:underline cursor-pointer" variant="link">
            {name}
          </Button>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </div>
    </Card>
  );
}
