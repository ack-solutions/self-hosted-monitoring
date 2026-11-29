import Button from '@mui/material/Button';
import SearchOffRounded from '@mui/icons-material/SearchOffRounded';
import { EmptyState } from '@shm/ui';

export function NotFoundPage() {
  return (
    <EmptyState
      icon={<SearchOffRounded />}
      title="Page not found"
      description="The page you are looking for does not exist or may have been moved."
      action={
        <Button variant="contained" href="/">
          Go to dashboard
        </Button>
      }
    />
  );
}
