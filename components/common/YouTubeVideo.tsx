interface YouTubeVideoProps {
  videoId: string;
  title: string;
  className?: string;
}

export function YouTubeVideo({ videoId, title, className }: YouTubeVideoProps) {
  return (
    <iframe
      src={`https://www.youtube-nocookie.com/embed/${videoId}`}
      title={title}
      className={className}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}
