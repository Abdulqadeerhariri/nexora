import Stories from '../Stories.jsx'
import Trending from '../Trending.jsx'
import Footer from '../footer/Footer.jsx'

function RightSidebar() {
  return (
    <aside className="right-column" aria-label="Discover">
      <div className="right-column-stories">
        <Stories />
      </div>
      <div className="right-column-trending">
        <Trending />
      </div>
      <Footer />
    </aside>
  )
}

export default RightSidebar
