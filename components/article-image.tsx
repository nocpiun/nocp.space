export function ArticleImage({
  src,
  alt
}: React.ComponentProps<"img">) {
  return (
    <span className="block text-center">
      <img className="max-w-xl max-xl:max-w-full mt-6 mb-2 ml-auto mr-auto" src={src} alt={alt}/>
      <span
        className="text-sm text-secondary-foreground"
        dangerouslySetInnerHTML={{ __html: alt ?? "" }}/>
    </span>
  );
}
