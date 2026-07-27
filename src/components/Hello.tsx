import { useState } from 'react';
import { Button } from './ui/button';

export default function Hello({ name = 'world' }: { name?: string }) {
  const [count, setCount] = useState(0);
  return (
    <div>
      <p>Hello, {name}! 👋</p>
      <Button onClick={() => setCount((c) => c + 1)}>
        clicked {count}x
      </Button>
    </div>
  );
}
