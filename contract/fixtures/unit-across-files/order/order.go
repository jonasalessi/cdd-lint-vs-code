package order

type Order struct {
	items []int
}

func (o Order) IsEmpty() bool {
	return len(o.items) == 0
}
