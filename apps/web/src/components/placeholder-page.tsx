type PlaceholderPageProps = {
  title: string
  description: string
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div className="flex max-w-2xl min-w-0 flex-col gap-2">
      <h1 className="text-2xl font-medium">{title}</h1>
      <p className="text-muted-foreground">{description}</p>
    </div>
  )
}
