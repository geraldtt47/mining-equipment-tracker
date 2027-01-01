import { View } from "react-native";

import { Button } from "@repo/ui-mobile/components/ui/button";
import { Text } from "@repo/ui-mobile/components/ui/text";
import { cn } from "@repo/ui-mobile/lib/utils";

type PaginationProps = {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  className?: string;
};

function Pagination({ page, pageCount, onPageChange, className }: PaginationProps) {
  return (
    <View className={cn("flex flex-row items-center gap-2", className)}>
      <Button
        variant="outline"
        disabled={page <= 1}
        onPress={() => onPageChange(page - 1)}
      >
        <Text>Prev</Text>
      </Button>
      <Text className="text-muted-foreground text-sm">
        {page} / {pageCount}
      </Text>
      <Button
        variant="outline"
        disabled={page >= pageCount}
        onPress={() => onPageChange(page + 1)}
      >
        <Text>Next</Text>
      </Button>
    </View>
  );
}

export { Pagination };
