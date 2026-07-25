import { useState } from 'react';

export default function Hello({ name = 'world' }: { name?: string }) {
  const [count, setCount] = useState(0);
  return (
    <div>
      <p>Hello, {name}! 👋</p>
      <button onClick={() => setCount((c) => c + 1)}>
        clicked {count}x
      </button>
    </div>
  );
}
