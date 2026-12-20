package shop

func discount(total int) int {
	if total > 100 {
		return 10
	}
	return 0
}

func shipping(total int) int {
	if total > 50 {
		return 0
	}
	return 5
}

func (o Order) Total() int {
	sum := 0
	for _, item := range o.items {
		sum += item
	}
	return sum
}
